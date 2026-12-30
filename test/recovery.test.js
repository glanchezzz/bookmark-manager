import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyLibrary,createCollection,addBookmark,setBookmarkState} from '../src/domain.js';
import {KEY} from '../src/store.js';
import {guardDrafts,readForReload} from '../src/recovery.js';
const at='2026-12-30T17:00:00.000Z';
const library=addBookmark(createCollection(emptyLibrary(),'Reading','reading'),{title:'Demo',url:'https://example.com/',tags:['demo'],collectionId:'reading'},'demo',at);
const original=(({title,url,notes,tags,collectionId})=>({title,url,notes,tags,collectionId}))(library.bookmarks[0]);
function source(raw){let writes=0;return {getItem:key=>key===KEY?raw:null,setItem(){writes++;},get writes(){return writes;}};}
test('unrelated state changes reload without rebasing editable draft fields or writing source',()=>{
 const changed=setBookmarkState(library,'demo',{read:true},'2026-12-30T17:01:00.000Z'),storage=source(JSON.stringify(changed));
 const drafts={captureCollectionId:'reading',bookmarks:[{bookmarkId:'demo',original}],collections:[{collectionId:'reading',originalName:'Reading'}]},before=structuredClone(drafts);
 assert.deepEqual(readForReload(storage,drafts).library,changed);assert.deepEqual(drafts,before);assert.equal(storage.writes,0);
});
test('missing capture reference and changed bookmark/collection bases pause reload',()=>{
 assert.throws(()=>guardDrafts(emptyLibrary(),{captureCollectionId:'reading'}),/capture draft collection/);
 const changed=structuredClone(library);changed.bookmarks[0].notes='Changed elsewhere';assert.throws(()=>guardDrafts(changed,{bookmarks:[{bookmarkId:'demo',original}]}),/link changed/);
 assert.throws(()=>guardDrafts(emptyLibrary(),{bookmarks:[{bookmarkId:'demo',original,selectedCollectionId:null}]}),/link changed/);
 const renamed=structuredClone(library);renamed.collections[0].name='New name';assert.throws(()=>guardDrafts(renamed,{collections:[{collectionId:'reading',originalName:'Reading'}]}),/collection changed/);
});
test('reload protects a newly selected edit collection even when the original bookmark is unchanged',()=>{
 const withExtra=createCollection(library,'Other shelf','other'),drafts={bookmarks:[{bookmarkId:'demo',original,selectedCollectionId:'other'}]},before=structuredClone(drafts);
 assert.deepEqual(readForReload(source(JSON.stringify(withExtra)),drafts).library,withExtra);
 const removed=source(JSON.stringify(library));assert.throws(()=>readForReload(removed,drafts),/edit draft collection was removed/);assert.deepEqual(drafts,before);assert.equal(removed.writes,0);
});
test('corrupt inaccessible and repaired source reloads never write or erase original text',()=>{
 const corrupt=source('{broken');assert.ok(readForReload(corrupt,{}).error);assert.equal(readForReload(corrupt,{}).snapshot,'{broken');assert.equal(corrupt.writes,0);
 assert.ok(readForReload({getItem(){throw new Error('Denied');}},{}).error);const repaired=source(JSON.stringify(library));assert.deepEqual(readForReload(repaired,{}).library,library);assert.equal(repaired.writes,0);
});
