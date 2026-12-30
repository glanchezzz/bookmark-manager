import {selectBookmarks,validateLibrary} from './domain.js';
const cell=value=>{let text=String(value);if(/^[\s\u0000-\u001f]*[=+@-]/.test(text)||/^[\t\r\n]/.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"';};
export function libraryCsv(input,filters={}){
 const library=validateLibrary(input),names=new Map(library.collections.map(c=>[c.id,c.name]));
 const rows=[['ID','Title','URL','Collection','Tags','Notes','Read','Favorite','Archived','Saved UTC','Updated UTC']];
 for(const b of selectBookmarks(library,filters))rows.push([b.id,b.title,b.url,names.get(b.collectionId)??'',b.tags.join('; '),b.notes,b.read?'yes':'no',b.favorite?'yes':'no',b.archived?'yes':'no',b.createdAt,b.updatedAt]);
 return rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
}
export function libraryText(input,filters={}){
 const library=validateLibrary(input),rows=selectBookmarks(library,filters),names=new Map(library.collections.map(c=>[c.id,c.name])),{query='',collectionId=null,tag=null,view='active',sort='newest'}=filters;
 const lines=['Link Cabinet / filtered library',`Search: ${query.trim()||'(none)'}`,`View: ${view} | Collection: ${collectionId===null?'(all)':names.get(collectionId)} | Tag: ${tag??'(all)'} | Sort: ${sort}`,`Links: ${rows.length}`,''];
 for(const b of rows)lines.push(b.title,b.url,`Collection: ${names.get(b.collectionId)??'Unfiled'} | Tags: ${b.tags.join(', ')||'(none)'}`,`Read: ${b.read?'yes':'no'} | Favorite: ${b.favorite?'yes':'no'} | Archived: ${b.archived?'yes':'no'}`,`Notes: ${b.notes||'(none)'}`,`Saved UTC: ${b.createdAt} | Updated UTC: ${b.updatedAt}`,'');
 lines.push('Report only. Use a full JSON backup to restore the library. No target URLs were fetched.');return lines.join('\n')+'\n';
}
