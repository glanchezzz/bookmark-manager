const id=v=>{if(typeof v!=='string'||!/^[A-Za-z0-9_-]{1,100}$/.test(v))throw new Error('Invalid identifier.');return v;};
const text=(v,max,optional=false)=>{if(typeof v!=='string'||v.length>max||(!optional&&!v.trim()))throw new Error('Invalid text field.');return v.trim();};
const date=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString()!==v)throw new Error('Use a canonical four-digit-year UTC timestamp.');return v;};
const compare=(a,b)=>a<b?-1:a>b?1:0;
export function normalizeUrl(value){
 if(typeof value!=='string')throw new Error('URL must be text.');const raw=value.trim();if(!raw||raw.length>2048||/[\s\u0000-\u001f\u007f]/u.test(raw))throw new Error('Use a URL without embedded whitespace or controls.');
 let url;try{url=new URL(raw);}catch{throw new Error('Use a valid HTTP or HTTPS URL.');}
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw new Error('Only HTTP(S) links without credentials are supported.');if(url.href.length>2048)throw new Error('Normalized URL exceeds 2048 characters.');return url.href;
}
export function emptyLibrary(){return {version:1,collections:[],bookmarks:[]};}
export function validateLibrary(input){
 if(!input||input.version!==1||!Array.isArray(input.collections)||input.collections.length>100||!Array.isArray(input.bookmarks)||input.bookmarks.length>2000)throw new Error('Library supports 100 collections and 2000 bookmarks.');
 const collections=input.collections.map(c=>({id:id(c.id),name:text(c.name,60)}));
 if(new Set(collections.map(c=>c.id)).size!==collections.length||new Set(collections.map(c=>c.name.normalize('NFKC').toLowerCase())).size!==collections.length)throw new Error('Collection IDs and names must be unique.');
 const ids=new Set(collections.map(c=>c.id));
 const bookmarks=input.bookmarks.map(b=>{
  if(!Array.isArray(b.tags)||b.tags.length>12)throw new Error('Use up to 12 tags.');
  const tags=b.tags.map(t=>{if(typeof t!=='string')throw new Error('Invalid tag.');return text(t.normalize('NFKC').trim().toLowerCase(),24);}).sort(compare);
  if(new Set(tags).size!==tags.length)throw new Error('Tags must be unique.');
  if(b.collectionId!==null&&!ids.has(b.collectionId))throw new Error('Bookmark references a missing collection.');
  if(['read','archived','favorite'].some(key=>typeof b[key]!=='boolean'))throw new Error('Bookmark states must be boolean.');
  const createdAt=date(b.createdAt),updatedAt=date(b.updatedAt);if(updatedAt<createdAt)throw new Error('Updated time cannot precede creation.');
  return {id:id(b.id),title:text(b.title,160),url:normalizeUrl(b.url),notes:text(b.notes,5000,true),tags,collectionId:b.collectionId,read:b.read,archived:b.archived,favorite:b.favorite,createdAt,updatedAt};
 });
 if(new Set(bookmarks.map(b=>b.id)).size!==bookmarks.length||new Set(bookmarks.map(b=>b.url)).size!==bookmarks.length)throw new Error('Bookmark IDs and normalized URLs must be unique.');return {version:1,collections,bookmarks};
}
export function createCollection(input,name,collectionId){const library=validateLibrary(input);return validateLibrary({...library,collections:[...library.collections,{id:collectionId,name}]});}
export function addBookmark(input,fields,bookmarkId,at){const library=validateLibrary(input);return validateLibrary({...library,bookmarks:[...library.bookmarks,{id:bookmarkId,title:fields.title,url:fields.url,notes:fields.notes??'',tags:fields.tags??[],collectionId:fields.collectionId??null,read:false,archived:false,favorite:false,createdAt:at,updatedAt:at}]});}
export function setBookmarkState(input,bookmarkId,changes,at){const library=validateLibrary(input),current=library.bookmarks.find(b=>b.id===bookmarkId);if(!current)throw new Error('Bookmark not found.');const projected={};for(const key of ['read','archived','favorite'])if(Object.hasOwn(changes,key))projected[key]=changes[key];if(Object.keys(projected).every(key=>current[key]===projected[key]))throw new Error('Change at least one bookmark state.');date(at);if(at<current.updatedAt)throw new Error('State changes must be chronological.');return validateLibrary({...library,bookmarks:library.bookmarks.map(b=>b.id===bookmarkId?{...b,...projected,updatedAt:at}:b)});}
export function selectBookmarks(input,{query='',collectionId=null,tag=null,view='active',sort='newest'}={}){
 const library=validateLibrary(input);if(typeof query!=='string'||(collectionId!==null&&!library.collections.some(c=>c.id===collectionId))||(tag!==null&&typeof tag!=='string')||!['active','all','unread','read','favorites','archived'].includes(view)||!['newest','updated','title'].includes(sort))throw new Error('Invalid bookmark filters.');
 const names=new Map(library.collections.map(c=>[c.id,c.name])),q=query.trim().toLowerCase();
 return library.bookmarks.filter(b=>(collectionId===null||b.collectionId===collectionId)&&(tag===null||b.tags.includes(tag))&&(view==='all'||(view==='archived'?b.archived:!b.archived&&(view==='active'||view==='unread'&&!b.read||view==='read'&&b.read||view==='favorites'&&b.favorite)))&&[b.title,b.url,b.notes,...b.tags,names.get(b.collectionId)??''].some(v=>v.toLowerCase().includes(q))).sort((a,b)=>(sort==='title'?compare(a.title.toLowerCase(),b.title.toLowerCase()):compare(b[sort==='newest'?'createdAt':'updatedAt'],a[sort==='newest'?'createdAt':'updatedAt']))||compare(a.id,b.id));
}
