import {validateLibrary} from './domain.js';
import {readLibrary} from './store.js';
const editable=b=>({title:b.title,url:b.url,notes:b.notes,tags:b.tags,collectionId:b.collectionId});
export function guardDrafts(input,{captureCollectionId=null,bookmarks=[],collections=[]}={}){
 const library=validateLibrary(input);
 if(captureCollectionId!==null&&!library.collections.some(c=>c.id===captureCollectionId))throw new Error('The capture draft collection was removed. Copy the draft and choose another collection before reloading.');
 for(const {bookmarkId,original,selectedCollectionId=original.collectionId} of bookmarks){
  if(selectedCollectionId!==null&&!library.collections.some(c=>c.id===selectedCollectionId))throw new Error('An edit draft collection was removed. Copy or cancel that edit before reloading.');
  const saved=library.bookmarks.find(b=>b.id===bookmarkId);if(!saved||JSON.stringify(editable(saved))!==JSON.stringify(original))throw new Error('A link changed or was removed beneath an edit draft. Copy or cancel that edit before reloading.');
 }
 for(const {collectionId,originalName} of collections){const saved=library.collections.find(c=>c.id===collectionId);if(!saved||saved.name!==originalName)throw new Error('A collection changed or was removed beneath a rename draft. Copy or cancel that draft before reloading.');}
 return library;
}
export function readForReload(storage,drafts){const result=readLibrary(storage);if(!result.error)guardDrafts(result.library,drafts);return result;}
