import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {emptyLibrary,setBookmarkState} from '../src/domain.js';
import {bookmarkBase,editBookmark,renameCollection} from '../src/editing.js';
import {createBackup,parseBackup} from '../src/backup.js';
import {readLibrary,saveLibrary} from '../src/store.js';
import {readForReload} from '../src/recovery.js';
const fixture=readFileSync(new URL('../docs/demo-backup.json',import.meta.url),'utf8');
const at='2026-12-30T12:00:00.000Z';
function memory(){const map=new Map();return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)};}
const persist=(storage,library)=>saveLibrary(storage,library,readLibrary(storage).snapshot).library;
test('portable lifecycle preserves stable references states and full restoration',()=>{
 const source=JSON.parse(fixture),before=structuredClone(source),storage=memory();
 let library=persist(storage,parseBackup(fixture,emptyLibrary()).library);const original=library.bookmarks[0];
 library=persist(storage,editBookmark(library,original.id,{title:'Revised guide',url:'https://example.com/reading-updated'},bookmarkBase(original),at));
 library=persist(storage,renameCollection(library,'demo-reading','Weekend reading','Fictional reading'));
 assert.equal(library.bookmarks[0].id,original.id);assert.equal(library.bookmarks[0].collectionId,original.collectionId);assert.equal(library.bookmarks[0].favorite,true);assert.equal(library.bookmarks[0].read,false);
 for(const changes of [{read:true},{archived:true},{archived:false}])library=persist(storage,setBookmarkState(library,original.id,changes,at));
 assert.equal(library.bookmarks[0].read,true);assert.equal(library.bookmarks[0].favorite,true);assert.equal(library.bookmarks[0].archived,false);
 const backup=createBackup(library),fresh=memory();persist(fresh,parseBackup(backup,emptyLibrary()).library);assert.deepEqual(readLibrary(fresh).library,library);
 const repeat=parseBackup(backup,library);assert.equal(repeat.addedBookmarks,0);assert.equal(repeat.addedCollections,0);assert.deepEqual(repeat.library,library);
 const old=parseBackup(fixture,library);assert.deepEqual(old.bookmarkConflicts,['demo-guide']);assert.deepEqual(old.collectionConflicts,['demo-reading']);assert.deepEqual(old.library,library);
 const collision=structuredClone(source.library);collision.bookmarks[0].id='collision';assert.throws(()=>parseBackup(createBackup(collision),source.library),/unique/);
 const names=structuredClone(source.library);names.collections[0].id='collision';names.bookmarks=[];assert.throws(()=>parseBackup(createBackup(names),source.library),/unique/);
 assert.deepEqual(source,before);
});
test('stale editable context blocks reload and saving while retaining external draft',()=>{
 const storage=memory(),library=persist(storage,parseBackup(fixture,emptyLibrary()).library),original=bookmarkBase(library.bookmarks[0]);
 const draft={title:'Unsaved draft'},guards={bookmarks:[{bookmarkId:'demo-guide',original}]};
 assert.deepEqual(readForReload(storage,guards).library,library);
 const changed=editBookmark(library,'demo-guide',{title:'New saved title'},original,at);persist(storage,changed);
 assert.throws(()=>readForReload(storage,guards),/changed or was removed/);assert.throws(()=>editBookmark(changed,'demo-guide',draft,original,at),/changed since/);
 assert.equal(draft.title,'Unsaved draft');assert.deepEqual(readLibrary(storage).library,changed);
});
