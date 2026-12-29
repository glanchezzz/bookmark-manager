import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyLibrary,createCollection,addBookmark,setBookmarkState} from '../src/domain.js';
import {KEY,readLibrary,saveLibrary,readOriginalLibrary} from '../src/store.js';
function memory(initial=null){const map=new Map(initial===null?[]:[[KEY,initial]]);let writes=0;return {map,getItem:key=>map.get(key)??null,setItem:(key,value)=>{writes++;map.set(key,value);},get writes(){return writes;}};}

test('empty library reads without writes and roundtrips projected state',()=>{
 const storage=memory(),initial=readLibrary(storage);assert.deepEqual(initial,{library:emptyLibrary(),snapshot:null,error:null});assert.equal(storage.writes,0);
 const input={...emptyLibrary(),ignored:'extra'},saved=saveLibrary(storage,input,null);
 assert.deepEqual(saved.library,emptyLibrary());assert.deepEqual(readLibrary(storage),saved);assert.equal(storage.writes,1);assert.equal(JSON.parse(saved.snapshot).ignored,undefined);assert.equal(input.ignored,'extra');assert.equal(readOriginalLibrary(storage),saved.snapshot);
});

test('corrupt unsupported and malformed sources remain verbatim and read only',()=>{
 for(const raw of ['{broken','null','[]','{}','{"version":99}','{"version":1,"collections":[null],"bookmarks":[]}']){
  const storage=memory(raw),loaded=readLibrary(storage);assert.ok(loaded.error);assert.equal(loaded.snapshot,raw);assert.deepEqual(loaded.library,emptyLibrary());assert.equal(storage.writes,0);
  assert.throws(()=>saveLibrary(storage,emptyLibrary(),raw));assert.equal(storage.getItem(KEY),raw);assert.equal(readOriginalLibrary(storage),raw);assert.equal(storage.writes,0);
 }
});

test('raw snapshot comparison rejects stale writes including formatting only changes',()=>{
 const storage=memory(),saved=saveLibrary(storage,emptyLibrary(),null);
 assert.throws(()=>saveLibrary(storage,emptyLibrary(),null),/another tab/);assert.equal(storage.getItem(KEY),saved.snapshot);
 const external=' '+saved.snapshot+' ';storage.map.set(KEY,external);
 assert.throws(()=>saveLibrary(storage,emptyLibrary(),saved.snapshot),/another tab/);assert.equal(storage.getItem(KEY),external);assert.equal(storage.writes,1);
});

test('invalid input and quota failures never replace saved library',()=>{
 const storage=memory(),saved=saveLibrary(storage,emptyLibrary(),null);
 assert.throws(()=>saveLibrary(storage,{version:99},saved.snapshot));assert.equal(storage.writes,1);
 storage.setItem=()=>{throw new Error('quota');};assert.throws(()=>saveLibrary(storage,emptyLibrary(),saved.snapshot),/quota/);assert.equal(storage.getItem(KEY),saved.snapshot);
});

test('inaccessible storage returns readonly empty state and original access propagates errors',()=>{
 const storage={getItem:()=>{throw new Error('blocked');},setItem:()=>{throw new Error('must not write');}};
 const loaded=readLibrary(storage);assert.ok(loaded.error);assert.equal(loaded.snapshot,null);assert.deepEqual(loaded.library,emptyLibrary());
 assert.throws(()=>saveLibrary(storage,emptyLibrary(),null),/cannot be read/);assert.throws(()=>readOriginalLibrary(storage),/blocked/);assert.ok(readLibrary(undefined).error);
});

test('real collection bookmark and states roundtrip with nested extras projected away',()=>{
 let source=createCollection(emptyLibrary(),'Examples','collection');
 source=addBookmark(source,{title:'<script>inert</script>',url:'https://EXAMPLE.com:443/path',collectionId:'collection',tags:['Demo'],notes:'Example'},'bookmark','2026-12-29T12:00:00.000Z');
 source=setBookmarkState(source,'bookmark',{favorite:true,read:true},'2026-12-29T12:01:00.000Z');
 const input={...source,bookmarks:source.bookmarks.map(bookmark=>({...bookmark,ignored:'extra'}))};
 const storage=memory(),saved=saveLibrary(storage,input,null);
 assert.deepEqual(saved.library,source);assert.deepEqual(readLibrary(storage).library,source);
 assert.equal(source.bookmarks[0].url,'https://example.com/path');assert.equal(JSON.parse(saved.snapshot).bookmarks[0].ignored,undefined);assert.equal(input.bookmarks[0].ignored,'extra');
});
