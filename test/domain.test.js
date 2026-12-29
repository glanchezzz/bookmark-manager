import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeUrl,emptyLibrary,validateLibrary,createCollection,addBookmark,setBookmarkState,selectBookmarks} from '../src/domain.js';
const at='2026-12-29T10:00:00.000Z',later='2026-12-29T11:00:00.000Z';
const initial=()=>addBookmark(createCollection(emptyLibrary(),'Reading','c'),{title:'Article',url:'https://EXAMPLE.com:443/path#one',tags:[' JS ','Web'],collectionId:'c'},'a',at);
test('URLs normalize host ports preserve fragments and reject unsafe values',()=>{
 assert.equal(normalizeUrl(' https://EXAMPLE.com:443/path?q=1#part '),'https://example.com/path?q=1#part');
 for(const url of ['javascript:alert(1)','data:text/plain,x','file:///x','https://user:pass@example.com','https://example.com/a b','https://exa\nmple.com'])assert.throws(()=>normalizeUrl(url));
 assert.throws(()=>addBookmark(initial(),{title:'Duplicate',url:'https://example.com/path#one'},'b',at),/unique/);
 assert.equal(addBookmark(initial(),{title:'Other fragment',url:'https://example.com/path#two'},'b',at).bookmarks.length,2);
});
test('normalization references limits and state chronology enforce invariants',()=>{
 const library=initial();assert.deepEqual(library.bookmarks[0].tags,['js','web']);
 assert.throws(()=>createCollection(library,' reading ','d'),/unique/);
 for(const fields of [{tags:['JS','js']},{tags:Array(13).fill('x')},{tags:['x'.repeat(25)]},{collectionId:'missing'}])assert.throws(()=>addBookmark(emptyLibrary(),{title:'X',url:'https://x.test',...fields},'x',at));
 const changed=setBookmarkState(library,'a',{favorite:true},later);assert.throws(()=>setBookmarkState(changed,'a',{read:true},at),/chronological/);
 assert.throws(()=>setBookmarkState(library,'a',{favorite:false},later));assert.throws(()=>setBookmarkState(library,'a',{read:'yes'},later));
 assert.throws(()=>validateLibrary({...library,collections:Array(101).fill(library.collections[0])}));assert.throws(()=>validateLibrary({...library,bookmarks:Array(2001).fill(library.bookmarks[0])}));
});
test('immutable projection and forced initial states strip unknown input',()=>{
 const library=initial(),before=structuredClone(library);const changed=setBookmarkState(library,'a',{read:true,title:'ignored'},later);
 assert.deepEqual(library,before);assert.equal(changed.bookmarks[0].title,'Article');
 const forced=addBookmark(emptyLibrary(),{title:'X',url:'http://x.test',read:true,favorite:true,secret:'discard'},'x',at).bookmarks[0];
 assert.equal(forced.read,false);assert.equal(forced.favorite,false);assert.equal(forced.secret,undefined);
 const rows=selectBookmarks(library);rows[0].tags.push('mutated');assert.deepEqual(library,before);
});
test('views collection tag and query filters compose with stable sorting',()=>{
 let library=initial();library=addBookmark(library,{title:'Earlier alphabet',url:'https://other.test',notes:'Useful notes',tags:['web']},'b',later);
 library=setBookmarkState(library,'a',{favorite:true,read:true},later);
 assert.deepEqual(selectBookmarks(library,{query:'reading',tag:'web',collectionId:'c',view:'favorites'}).map(b=>b.id),['a']);
 assert.deepEqual(selectBookmarks(library,{view:'unread'}).map(b=>b.id),['b']);
 assert.deepEqual(selectBookmarks(library,{sort:'title'}).map(b=>b.id),['a','b']);
 library=setBookmarkState(library,'a',{archived:true},later);
 assert.deepEqual(selectBookmarks(library,{view:'favorites'}),[]);assert.deepEqual(selectBookmarks(library,{view:'archived'}).map(b=>b.id),['a']);
 assert.equal(selectBookmarks(library,{view:'all'}).length,2);assert.throws(()=>selectBookmarks(library,{collectionId:'bad'}));
});

test('normalized URL length is bounded and accepted URLs are idempotent',()=>{
 assert.throws(()=>normalizeUrl('https://example.com/'+'界'.repeat(500)),/Normalized URL exceeds/);
 for(const value of ['https://EXAMPLE.com:443/界?q=茶#片','http://example.com:80/path','https://example.com/a%20b']){
  const normalized=normalizeUrl(value);assert.equal(normalizeUrl(normalized),normalized);
  const library=addBookmark(emptyLibrary(),{title:'Normalized',url:value},'normalized',at);
  assert.deepEqual(validateLibrary(library),library);
 }
});
