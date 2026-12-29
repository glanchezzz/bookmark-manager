import {emptyLibrary,validateLibrary} from './domain.js';
export const KEY='linkCabinet.v1';
export function readLibrary(storage){
 let snapshot=null;
 try{snapshot=storage.getItem(KEY);return {library:snapshot===null?emptyLibrary():validateLibrary(JSON.parse(snapshot)),snapshot,error:null};}
 catch{return {library:emptyLibrary(),snapshot,error:'Saved bookmarks cannot be read. Original storage was preserved; changes are blocked.'};}
}
export function saveLibrary(storage,input,expectedSnapshot){
 const library=validateLibrary(input),current=readLibrary(storage);
 if(current.error)throw new Error(current.error);
 if(current.snapshot!==expectedSnapshot)throw new Error('Saved bookmarks changed in another tab. Preserve your draft and reload before saving.');
 const snapshot=JSON.stringify(library);storage.setItem(KEY,snapshot);return {library,snapshot,error:null};
}
export function readOriginalLibrary(storage){return storage.getItem(KEY);}
