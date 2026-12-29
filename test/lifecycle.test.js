import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyLibrary,createCollection,addBookmark,setBookmarkState,selectBookmarks} from '../src/domain.js';
import {readLibrary,saveLibrary,KEY} from '../src/store.js';
const at='2026-12-29T17:00:00.000Z',fields={title:'Example reading',url:'https://example.com/reading#notes',notes:'Fictional useful context',tags:['Reading'],collectionId:'reading'};
function memory(){const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};}
test('capture, read, favorite, archive and restore preserve identity collection and tags across reloads',()=>{
 const storage=memory();let saved=saveLibrary(storage,createCollection(emptyLibrary(),'Weekend reading','reading'),null);
 saved=saveLibrary(storage,addBookmark(saved.library,fields,'example',at),saved.snapshot);
 assert.equal(selectBookmarks(readLibrary(storage).library,{view:'unread',collectionId:'reading',tag:'reading'}).length,1);
 saved=saveLibrary(storage,setBookmarkState(saved.library,'example',{read:true,favorite:true},'2026-12-29T17:01:00.000Z'),saved.snapshot);
 assert.equal(selectBookmarks(saved.library,{view:'favorites'}).length,1);
 saved=saveLibrary(storage,setBookmarkState(saved.library,'example',{archived:true},'2026-12-29T17:02:00.000Z'),saved.snapshot);
 assert.equal(selectBookmarks(saved.library,{view:'favorites'}).length,0);assert.equal(selectBookmarks(saved.library,{view:'archived'}).length,1);
 saved=saveLibrary(storage,setBookmarkState(saved.library,'example',{archived:false},'2026-12-29T17:03:00.000Z'),saved.snapshot);
 const bookmark=readLibrary(storage).library.bookmarks[0];assert.equal(bookmark.id,'example');assert.equal(bookmark.read,true);assert.equal(bookmark.favorite,true);assert.equal(bookmark.url,fields.url);assert.deepEqual(bookmark.tags,['reading']);assert.equal(bookmark.collectionId,'reading');assert.equal(bookmark.createdAt,at);
 assert.throws(()=>addBookmark(saved.library,{...fields,url:'https://EXAMPLE.com:443/reading#notes'},'duplicate','2026-12-29T17:04:00.000Z'));
});
test('stale and quota failures preserve saved states and caller capture draft',()=>{
 const storage=memory(),first=saveLibrary(storage,addBookmark(createCollection(emptyLibrary(),'Weekend reading','reading'),fields,'example',at),null),draft={...fields,title:'Unsaved draft'},before=structuredClone(draft);
 const favorite=setBookmarkState(first.library,'example',{favorite:true},'2026-12-29T17:01:00.000Z');
 assert.throws(()=>saveLibrary({getItem:storage.getItem,setItem(){throw new Error('Quota full');}},favorite,first.snapshot),/Quota full/);assert.equal(storage.getItem(KEY),first.snapshot);
 saveLibrary(storage,favorite,first.snapshot);const stale=setBookmarkState(first.library,'example',{read:true},'2026-12-29T17:02:00.000Z');assert.throws(()=>saveLibrary(storage,stale,first.snapshot),/changed in another tab/);assert.deepEqual(readLibrary(storage).library,favorite);assert.deepEqual(draft,before);
});
