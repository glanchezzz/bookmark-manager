import {createCollection,addBookmark,selectBookmarks,setBookmarkState} from './domain.js';
import {KEY,readLibrary,saveLibrary,readOriginalLibrary} from './store.js';
import {createBackup,parseBackup,MAX_BACKUP_BYTES} from './backup.js';
import {readForReload} from './recovery.js';
import {bookmarkBase,editBookmark,renameCollection} from './editing.js';
import {libraryCsv,libraryText} from './reports.js';
const $=id=>document.getElementById(id);
const el=(tag,text,className)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
let storage;try{storage=window.localStorage;}catch{}
let {library,snapshot,error}=readLibrary(storage),readOnly=Boolean(error),view='active';
const bookmarkDrafts=new Map(),collectionDrafts=new Map();
const message=(text,failed=false)=>{$('message').textContent=text;$('message').classList.toggle('error',failed);};
const filters=()=>({query:$('search').value,collectionId:JSON.parse($('collectionFilter').value),tag:JSON.parse($('tagFilter').value),view,sort:$('sort').value});
function assertFresh(){if(readOnly)throw new Error('Saving is paused to preserve the original library.');if(storage.getItem(KEY)!==snapshot)throw new Error('Saved links changed in another tab. Use Reload saved library to check drafts before refreshing.');}
function persist(next){assertFresh();const saved=saveLibrary(storage,next,snapshot);library=saved.library;snapshot=saved.snapshot;}
function download(text,filename,type='text/plain;charset=utf-8'){const url=URL.createObjectURL(new Blob([text],{type})),link=el('a');link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function options(id,rows,allText){const select=$(id),previous=select.value;select.replaceChildren();const all=el('option',allText);all.value='null';select.append(all);for(const [value,text] of rows){const option=el('option',text);option.value=JSON.stringify(value);select.append(option);}select.value=[...select.options].some(option=>option.value===previous)?previous:'null';}
function renderFilters(){
 const collections=[...library.collections].sort((a,b)=>a.name.localeCompare(b.name)).map(c=>[c.id,c.name]);
 options('collectionFilter',collections,'All collections');options('collection',collections,'Unfiled');
 options('tagFilter',[...new Set(library.bookmarks.flatMap(b=>b.tags))].sort().map(tag=>[tag,tag]),'All tags');
}
function renderCards(){
 const bookmarks=selectBookmarks(library,filters()),container=$('bookmarks');container.replaceChildren();
 const archived=library.bookmarks.filter(b=>b.archived).length;$('resultCount').textContent=`${bookmarks.length} shown · ${library.bookmarks.length-archived} saved · ${archived} archived`;
 if(!bookmarks.length){const empty=el('div',undefined,'empty');empty.append(el('h3',library.bookmarks.length?'Nothing on this shelf.':'Good finds belong here.'),el('p',library.bookmarks.length?'Try another view, collection, tag or search.':'Save a useful link, add a note, and give it a little room.'));container.append(empty);return;}
 const collections=new Map(library.collections.map(c=>[c.id,c.name]));
 for(const bookmark of bookmarks){
  const card=el('article',undefined,'link-card'),meta=el('div',undefined,'card-meta');meta.append(el('span',collections.get(bookmark.collectionId)||'Unfiled'),el('span',bookmark.archived?'ARCHIVED':bookmark.read?'READ':'TO READ',`state${bookmark.read?' read':''}`));
  const heading=el('h3'),link=el('a',bookmark.title);link.href=bookmark.url;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label',`${bookmark.title} (opens in a new tab)`);heading.append(link);
  card.append(meta,heading,el('p',new URL(bookmark.url).hostname,'domain'));
  if(bookmark.notes){const note=el('details',undefined,'note-details');note.append(el('summary','Saved note'),el('p',bookmark.notes,'notes'));card.append(note);}
  const tags=el('ul',undefined,'tags');tags.setAttribute('aria-label','Tags');for(const tag of bookmark.tags)tags.append(el('li',tag));card.append(tags);
  card.append(el('p',`Saved ${new Intl.DateTimeFormat(undefined,{dateStyle:'medium'}).format(new Date(bookmark.createdAt))}${bookmark.favorite?' · Favorite':''}`,'card-bottom'));
  const actions=el('div',undefined,'card-actions');
  for(const [key,label] of [['favorite',bookmark.favorite?'★ Favorite':'☆ Favorite'],['read',bookmark.read?'Mark unread':'Mark read'],['archived',bookmark.archived?'Restore':'Archive']]){
   const button=el('button',label);button.type='button';button.disabled=readOnly;button.dataset.bookmarkId=bookmark.id;button.dataset.action=key;
   if(key==='favorite')button.setAttribute('aria-pressed',String(bookmark.favorite));
   button.setAttribute('aria-label',`${key==='favorite'?(bookmark.favorite?'Remove favorite':'Favorite'):label}: ${bookmark.title}`);
   button.addEventListener('click',()=>changeState(bookmark.id,key));actions.append(button);
  }
  card.append(actions);
  renderBookmarkEditor(card,bookmark);
  container.append(card);
 }
}
function field(form,id,text,control){const label=el('label',text);control.id=id;label.htmlFor=id;label.append(control);form.append(label);return control;}
function renderBookmarkEditor(card,bookmark){
 const draft=bookmarkDrafts.get(bookmark.id);
 if(!draft){const edit=el('button','Edit link','edit-button');edit.type='button';edit.addEventListener('click',()=>{const original=bookmarkBase(bookmark);bookmarkDrafts.set(bookmark.id,{original,values:{...original,tags:original.tags.join(', ')}});renderCards();document.getElementById(`edit-title-${bookmark.id}`).focus();});card.append(edit);return;}
 const form=el('form',undefined,'edit-form');form.append(el('h4','Edit saved link'));
 const title=el('input');title.maxLength=160;title.required=true;title.value=draft.values.title;field(form,`edit-title-${bookmark.id}`,'Title',title);
 const url=el('input');url.type='url';url.maxLength=2048;url.required=true;url.value=draft.values.url;field(form,`edit-url-${bookmark.id}`,'Web address',url);
 const collection=el('select');const unfiled=el('option','Unfiled');unfiled.value='null';collection.append(unfiled);for(const c of library.collections){const option=el('option',c.name);option.value=JSON.stringify(c.id);collection.append(option);}collection.value=JSON.stringify(draft.values.collectionId);field(form,`edit-collection-${bookmark.id}`,'Collection',collection);
 const tags=el('input');tags.maxLength=350;tags.value=draft.values.tags;field(form,`edit-tags-${bookmark.id}`,'Tags (comma separated)',tags);
 const notes=el('textarea');notes.rows=4;notes.maxLength=5000;notes.value=draft.values.notes;field(form,`edit-notes-${bookmark.id}`,'Notes',notes);
 const remember=()=>{draft.values={title:title.value,url:url.value,collectionId:JSON.parse(collection.value),tags:tags.value,notes:notes.value};};for(const control of [title,url,tags,notes])control.addEventListener('input',remember);collection.addEventListener('change',remember);
 const failure=el('p',undefined,'error');failure.setAttribute('role','alert');const save=el('button','Save edit');save.type='submit';save.disabled=readOnly;const cancel=el('button','Cancel edit','secondary');cancel.type='button';cancel.addEventListener('click',()=>{if(confirm('Discard this unsaved link edit?')){bookmarkDrafts.delete(bookmark.id);renderCards();$('search').focus();}});const actions=el('div',undefined,'form-actions');actions.append(save,cancel);form.append(failure,actions);
 form.addEventListener('submit',event=>{
  event.preventDefault();failure.textContent='';
  try{const parsedTags=tags.value.trim()?tags.value.split(',').map(tag=>tag.trim()):[];persist(editBookmark(library,bookmark.id,{title:title.value,url:url.value,notes:notes.value,tags:parsedTags,collectionId:JSON.parse(collection.value)},draft.original,new Date().toISOString()));bookmarkDrafts.delete(bookmark.id);render();$('search').focus();message('Link edited. Its identity, saved time and reading/favorite/archive choices were kept.');}
  catch(error){failure.textContent=`${error.message} Your edit draft was kept.`;}
 });card.append(form);
}
function renderCollectionEditors(){
 const container=$('collectionEditors');container.replaceChildren();
 for(const collection of library.collections){
  const row=el('div',undefined,'collection-row'),draft=collectionDrafts.get(collection.id);
  if(!draft){const rename=el('button','Rename','secondary');rename.type='button';rename.setAttribute('aria-label',`Rename ${collection.name}`);rename.addEventListener('click',()=>{collectionDrafts.set(collection.id,{name:collection.name,originalName:collection.name});renderCollectionEditors();document.getElementById(`rename-${collection.id}`).focus();});row.append(el('span',collection.name),rename);}
  else{
   const form=el('form'),name=el('input');name.maxLength=60;name.required=true;name.value=draft.name;field(form,`rename-${collection.id}`,'Collection name',name);name.addEventListener('input',()=>{draft.name=name.value;});const failure=el('p',undefined,'error');failure.setAttribute('role','alert');const save=el('button','Save name');save.type='submit';save.disabled=readOnly;const cancel=el('button','Cancel rename','secondary');cancel.type='button';cancel.addEventListener('click',()=>{if(confirm('Discard this collection rename draft?')){collectionDrafts.delete(collection.id);renderCollectionEditors();$('collectionName').focus();}});form.append(save,cancel,failure);
   form.addEventListener('submit',event=>{event.preventDefault();failure.textContent='';try{persist(renameCollection(library,collection.id,name.value,draft.originalName));collectionDrafts.delete(collection.id);render();$('collectionName').focus();message('Collection renamed. All saved link references were kept.');}catch(error){failure.textContent=`${error.message} Your rename draft was kept.`;}});row.append(form);
  }container.append(row);
 }
}
function changeState(id,key){
 try{
  const current=library.bookmarks.find(bookmark=>bookmark.id===id);if(!current)throw new Error('Bookmark no longer exists.');
  persist(setBookmarkState(library,id,{[key]:!current[key]},new Date().toISOString()));renderCards();
  const target=[...document.querySelectorAll('[data-bookmark-id]')].find(button=>button.dataset.bookmarkId===id&&button.dataset.action===key)??[...document.querySelectorAll('[data-view]')].find(button=>button.dataset.view===view);target?.focus();
  message(key==='archived'?(current.archived?'Link restored to saved views.':'Link archived. Its reading and favorite states were kept.'):'Link state saved. No target page was fetched.');
 }catch(failure){message(`${failure.message} Saved links and form drafts were kept.`,true);}
}
function render(){renderFilters();renderCards();renderCollectionEditors();$('sourceProblem').hidden=!readOnly;$('bookmarkForm').querySelector('button[type="submit"]').disabled=readOnly;$('collectionForm').querySelector('button[type="submit"]').disabled=readOnly;for(const id of ['backupDownload','backupFile','csvDownload','textDownload'])$(id).disabled=readOnly;}
for(const id of ['search','sort','collectionFilter','tagFilter'])$(id).addEventListener(id==='search'?'input':'change',renderCards);
for(const button of document.querySelectorAll('[data-view]'))button.addEventListener('click',()=>{view=button.dataset.view;for(const tab of document.querySelectorAll('[data-view]'))tab.setAttribute('aria-pressed',String(tab===button));renderCards();});
$('newBookmark').addEventListener('click',()=>{$('intakeError').textContent='';$('intake').showModal();$('title').focus();});
$('closeIntake').addEventListener('click',()=>$('intake').close());
$('clearIntake').addEventListener('click',()=>{if(confirm('Discard this unsaved link draft?')){$('bookmarkForm').reset();$('intakeError').textContent='';$('title').focus();}});
$('bookmarkForm').addEventListener('submit',event=>{
 event.preventDefault();$('intakeError').textContent='';
 try{
  const tags=$('tags').value.trim()?$('tags').value.split(',').map(tag=>tag.trim()):[];
  persist(addBookmark(library,{title:$('title').value,url:$('url').value,notes:$('notes').value,tags,collectionId:JSON.parse($('collection').value)},crypto.randomUUID(),new Date().toISOString()));
  $('bookmarkForm').reset();$('intake').close();render();message('Link saved on this device. No preview was fetched.');
 }catch(failure){$('intakeError').textContent=`${failure.message} Your draft was kept.`;}
});
$('collectionForm').addEventListener('submit',event=>{
 event.preventDefault();$('collectionError').textContent='';
 try{persist(createCollection(library,$('collectionName').value,crypto.randomUUID()));$('collectionForm').reset();render();message('Collection created. Existing link drafts were kept.');}
 catch(failure){$('collectionError').textContent=`${failure.message} Your collection draft was kept.`;}
});
$('rawDownload').addEventListener('click',()=>{
 try{const raw=readOriginalLibrary(storage);if(raw===null)throw new Error('No original text is stored.');download(raw,'link-cabinet-original.txt');}
 catch(failure){message(failure.message,true);}
});
$('backupDownload').addEventListener('click',()=>{try{assertFresh();download(createBackup(library),'link-cabinet-backup.json','application/json');message('Full library backup downloaded. Keep it somewhere safe.');}catch(failure){message(failure.message,true);}});
for(const [id,report,extension,type] of [['csvDownload',libraryCsv,'csv','text/csv;charset=utf-8'],['textDownload',libraryText,'txt','text/plain;charset=utf-8']])$(id).addEventListener('click',()=>{
 try{assertFresh();download(report(library,filters()),`link-cabinet-view.${extension}`,type);message('Current filtered view exported. Reports are not restorable backups; no URLs were fetched.');}
 catch(failure){message(failure.message,true);}
});
$('backupFile').addEventListener('change',async()=>{
 const file=$('backupFile').files[0];if(!file)return;
 try{
  if(file.size>MAX_BACKUP_BYTES)throw new Error('Backup exceeds the 4 MiB limit.');
  const text=await file.text();assertFresh();const preview=parseBackup(text,library),conflicts=preview.collectionConflicts.length+preview.bookmarkConflicts.length;
  if(!preview.addedCollections&&!preview.addedBookmarks){message(`Nothing added. Kept ${preview.skippedCollections} collections and ${preview.skippedBookmarks} links with matching IDs; ${conflicts} versions differ.`);return;}
  if(!confirm(`Add ${preview.addedCollections} collections and ${preview.addedBookmarks} links? Keep ${preview.skippedCollections} saved collections and ${preview.skippedBookmarks} saved links, including ${conflicts} conflicting versions. Imported links referencing a saved collection ID use its saved name. Drafts will be kept.`))return;
  persist(preview.library);render();message(`Imported ${preview.addedCollections} collections and ${preview.addedBookmarks} links. Saved versions and drafts were kept.`);
 }catch(failure){message(`${failure.message} Saved links and drafts were kept.`,true);}
 finally{$('backupFile').value='';}
});
$('reloadSaved').addEventListener('click',()=>{
 try{storage=window.localStorage;}catch{readOnly=true;render();message('Saved storage is inaccessible. Writes are paused; drafts and the last readable view were kept.',true);return;}
 try{
  const next=readForReload(storage,{captureCollectionId:JSON.parse($('collection').value),bookmarks:[...bookmarkDrafts].map(([bookmarkId,draft])=>({bookmarkId,original:draft.original,selectedCollectionId:draft.values.collectionId})),collections:[...collectionDrafts].map(([collectionId,draft])=>({collectionId,originalName:draft.originalName}))});
  if(next.error){readOnly=true;render();message(`${next.error} Drafts and the last readable view were kept.`,true);return;}
  library=next.library;snapshot=next.snapshot;readOnly=false;render();message('Saved library reloaded. Capture, collection and edit drafts were kept.');
 }catch(failure){message(failure.message,true);}
});
window.addEventListener('storage',event=>{if(event.key===KEY||event.key===null)message('Saved links changed in another tab. Drafts were kept. Use Reload saved library before refreshing.',true);});
render();if(error)message(error,true);
