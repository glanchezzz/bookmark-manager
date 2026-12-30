import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyLibrary,createCollection,addBookmark,setBookmarkState} from '../src/domain.js';
import {createBackup,parseBackup,MAX_BACKUP_BYTES} from '../src/backup.js';
import {KEY,readLibrary,saveLibrary} from '../src/store.js';
const at='2026-12-30T12:00:00.000Z';
function sample(){return addBookmark(createCollection(emptyLibrary(),'Demo','c'),{title:'<script>inert</script>',url:'https://example.test/',collectionId:'c',notes:'Private text',tags:['demo']},'b',at);}
const pack=library=>JSON.stringify({version:1,library});
function memory(){const map=new Map();return {map,getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)};}

test('fresh restore and repeated merge are immutable and idempotent',()=>{
 const source=sample(),before=structuredClone(source),fresh=parseBackup(createBackup(source),emptyLibrary());
 assert.deepEqual(fresh.library,source);assert.equal(fresh.addedCollections,1);assert.equal(fresh.addedBookmarks,1);
 const repeat=parseBackup(createBackup(source),source);assert.equal(repeat.skippedCollections,1);assert.equal(repeat.skippedBookmarks,1);assert.deepEqual(repeat.collectionConflicts,[]);assert.deepEqual(repeat.bookmarkConflicts,[]);assert.deepEqual(source,before);
});

test('saved IDs win with separate conflicts and new bookmark references keep their IDs',()=>{
 const current=sample(),changed=setBookmarkState(current,'b',{favorite:true},at);
 const incoming=addBookmark({...changed,collections:[{id:'c',name:'Incoming label'}]},{title:'Another',url:'https://second.test/',collectionId:'c'},'new',at);
 const result=parseBackup(createBackup(incoming),current);
 assert.deepEqual(result.collectionConflicts,['c']);assert.deepEqual(result.bookmarkConflicts,['b']);assert.equal(result.addedBookmarks,1);
 assert.deepEqual(result.library.collections,current.collections);assert.deepEqual(result.library.bookmarks[0],current.bookmarks[0]);assert.equal(result.library.bookmarks[1].collectionId,'c');
});

test('new collection name or canonical URL collision rejects full merge',()=>{
 const current=sample();
 assert.throws(()=>parseBackup(pack({version:1,collections:[{id:'other',name:' DEMO '}],bookmarks:[]}),current),/unique/);
 const incoming=addBookmark(emptyLibrary(),{title:'Other',url:'https://EXAMPLE.test:443/'},'other',at);
 assert.throws(()=>parseBackup(createBackup(incoming),current),/unique/);
});

test('malformed versions types references and duplicate IDs reject',()=>{
 const current=sample();
 for(const text of ['bad','null','[]','{}',JSON.stringify({version:2,library:current}),pack({...current,bookmarks:[{...current.bookmarks[0],collectionId:'missing'}]}),pack({...current,bookmarks:[{...current.bookmarks[0],favorite:'true'}]}),pack({...current,collections:[...current.collections,...current.collections]})])assert.throws(()=>parseBackup(text,emptyLibrary()));
 assert.throws(()=>parseBackup({},emptyLibrary()));
 const unsafe={...current,bookmarks:[{...current.bookmarks[0],url:'javascript:alert(1)'}]};assert.throws(()=>createBackup(unsafe));
});

test('UTF8 input and generated output size caps and merged collection/bookmark bounds apply',()=>{
 const oversized='ñ'.repeat(MAX_BACKUP_BYTES/2+1);assert.ok(oversized.length<MAX_BACKUP_BYTES);assert.throws(()=>parseBackup(oversized,emptyLibrary()),/4 MiB/);
 const fullCollections={version:1,collections:Array.from({length:100},(_,i)=>({id:`c${i}`,name:`Collection ${i}`})),bookmarks:[]};
 assert.throws(()=>parseBackup(createBackup(sample()),fullCollections),/100/);
 const template=sample().bookmarks[0];
 const full={version:1,collections:[],bookmarks:Array.from({length:2000},(_,i)=>({...template,id:`b${i}`,url:`https://example.test/${i}`,collectionId:null}))};
 assert.throws(()=>parseBackup(createBackup(sample()),full),/2000/);
 assert.throws(()=>createBackup({...full,bookmarks:full.bookmarks.map(bookmark=>({...bookmark,notes:'x'.repeat(5000)}))}),/4 MiB/);
});

test('store restoration and stale quota corrupt failures preserve saved raw library',()=>{
 const storage=memory(),result=parseBackup(createBackup(sample()),emptyLibrary());
 const saved=saveLibrary(storage,result.library,null);assert.deepEqual(readLibrary(storage).library,result.library);
 assert.throws(()=>saveLibrary(storage,result.library,null),/another tab/);assert.equal(storage.getItem(KEY),saved.snapshot);
 storage.setItem=()=>{throw new Error('quota');};assert.throws(()=>saveLibrary(storage,result.library,saved.snapshot),/quota/);assert.equal(storage.getItem(KEY),saved.snapshot);
 storage.map.set(KEY,'{broken');assert.throws(()=>saveLibrary(storage,result.library,'{broken'));assert.equal(storage.getItem(KEY),'{broken');
});
