import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyLibrary,createCollection,addBookmark,setBookmarkState} from '../src/domain.js';
import {libraryCsv,libraryText} from '../src/reports.js';
const at='2026-12-30T17:00:00.000Z';
function fixture(){let library=createCollection(emptyLibrary(),'Reading','reading');library=addBookmark(library,{title:'Demo reading',url:'https://example.com/read',tags:['reading'],collectionId:'reading',notes:'Useful demo'},'a',at);library=addBookmark(library,{title:'Other archive',url:'https://example.com/archive'},'b',at);return setBookmarkState(library,'b',{archived:true},'2026-12-30T17:01:00.000Z');}
test('reports share composed view collection tag search and deterministic ordering without mutation',()=>{
 const library=fixture(),before=structuredClone(library),filters={query:'demo',collectionId:'reading',tag:'reading',view:'unread',sort:'title'};
 const csv=libraryCsv(library,filters),text=libraryText(library,filters);assert.match(csv,/"a","Demo reading","https:\/\/example.com\/read","Reading","reading","Useful demo","no","no","no"/);assert.doesNotMatch(csv,/Other archive/);assert.match(text,/Links: 1/);assert.match(text,/Collection: Reading/);assert.match(text,/View: unread/);assert.deepEqual(library,before);
 assert.match(libraryText(library,{view:'archived'}),/Other archive/);assert.doesNotMatch(libraryText(library,{view:'archived'}),/Demo reading/);
});
test('CSV quotes full multiline notes and neutralizes formula-like title collection tags and notes',()=>{
 let library=createCollection(emptyLibrary(),'@Reading','reading');library=addBookmark(library,{title:'=Demo, "quote"',url:'https://example.com/',collectionId:'reading',tags:['+tag'],notes:'-formula\nsecond line'},'a',at);
 const csv=libraryCsv(library);assert.match(csv,/"'=Demo, ""quote"""/);assert.match(csv,/"'@Reading"/);assert.match(csv,/"'\+tag"/);assert.match(csv,/"'-formula\nsecond line"/);assert.ok(csv.endsWith('\r\n'));
});
test('empty reports retain useful headers and malformed references or invalid filters reject',()=>{
 assert.equal(libraryCsv(emptyLibrary()).split('\r\n').length,2);assert.match(libraryText(emptyLibrary()),/Links: 0/);assert.throws(()=>libraryCsv(fixture(),{view:'deleted'}));assert.throws(()=>libraryText(fixture(),{collectionId:'missing'}));const invalid=fixture();invalid.bookmarks[0].collectionId='missing';assert.throws(()=>libraryCsv(invalid));
});
