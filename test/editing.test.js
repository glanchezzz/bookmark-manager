import test from 'node:test';import assert from 'node:assert/strict';
import {emptyLibrary,createCollection,addBookmark,setBookmarkState} from '../src/domain.js';
import {bookmarkBase,editBookmark,renameCollection} from '../src/editing.js';
import {saveLibrary,readLibrary} from '../src/store.js';
const at='2026-12-30T10:00:00.000Z',later='2026-12-30T11:00:00.000Z';
const initial=()=>addBookmark(createCollection(emptyLibrary(),'Reading','c'),{title:'Original',url:'https://example.com',collectionId:'c',tags:['web']},'b',at);

test('bookmark edit preserves stable identity state changes and input immutability',()=>{
 const input=initial(),base=bookmarkBase(input.bookmarks[0]);const current=setBookmarkState(input,'b',{favorite:true,read:true,archived:true},later),before=structuredClone(current);
 const edited=editBookmark(current,'b',{title:' Revised ',url:'https://EXAMPLE.com:443/new',tags:[' JS '],id:'wrong',read:false,createdAt:later},base,later);
 assert.equal(edited.bookmarks[0].id,'b');assert.equal(edited.bookmarks[0].createdAt,at);assert.equal(edited.bookmarks[0].url,'https://example.com/new');assert.deepEqual(edited.bookmarks[0].tags,['js']);
 for(const field of ['read','archived','favorite'])assert.equal(edited.bookmarks[0][field],true);assert.deepEqual(current,before);
});
test('stale no-op duplicate URL invalid reference and chronology reject',()=>{
 const input=initial(),base=bookmarkBase(input.bookmarks[0]);const edited=editBookmark(input,'b',{title:'New'},base,later);
 assert.throws(()=>editBookmark(edited,'b',{notes:'Stale'},base,later),/changed since/);
 assert.throws(()=>editBookmark(input,'b',{url:'https://EXAMPLE.com:443/'},base,later),/at least one/);
 assert.throws(()=>editBookmark(input,'missing',{title:'New'},base,later));assert.throws(()=>editBookmark(input,'b',{title:'New'},undefined,later));
 for(const changes of [{collectionId:'missing'},{tags:['web','WEB']},{title:''},{url:'javascript:alert(1)'}])assert.throws(()=>editBookmark(input,'b',changes,base,later));
 assert.throws(()=>editBookmark(edited,'b',{title:'Earlier'},bookmarkBase(edited.bookmarks[0]),at));
 const two=addBookmark(input,{title:'Other',url:'https://other.test'},'other',at);assert.throws(()=>editBookmark(two,'b',{url:'https://other.test/'},base,later),/unique/);
});
test('collection rename preserves references and rejects stale duplicate invalid and no-op names',()=>{
 const input=createCollection(initial(),'Work','work'),before=structuredClone(input),renamed=renameCollection(input,'c',' Leisure ',' Reading ');
 assert.equal(renamed.collections[0].id,'c');assert.equal(renamed.collections[0].name,'Leisure');assert.deepEqual(renamed.bookmarks,input.bookmarks);assert.deepEqual(input,before);
 for(const [name,original] of [['WORK','Reading'],['Reading','Reading'],['','Reading'],['New','Stale']])assert.throws(()=>renameCollection(input,'c',name,original));
 assert.throws(()=>renameCollection(input,'missing','New','Reading'));
});
test('quota failure preserves saved data and independent edit draft',()=>{
 let raw=null,full=false;const storage={getItem:()=>raw,setItem:(key,value)=>{if(full)throw new Error('Quota');raw=value;}};
 const saved=saveLibrary(storage,initial(),null),before=raw;full=true;
 const draft=editBookmark(saved.library,'b',{notes:'Unsaved note'},bookmarkBase(saved.library.bookmarks[0]),later);
 assert.throws(()=>saveLibrary(storage,draft,saved.snapshot),/Quota/);assert.equal(raw,before);assert.deepEqual(readLibrary(storage).library,saved.library);assert.equal(draft.bookmarks[0].notes,'Unsaved note');
});
