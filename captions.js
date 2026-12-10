(() => {
'use strict';
const LIMIT=15000,COUNT=20;
function clean(list){
 if(list==null)return [];
 if(!Array.isArray(list)||list.length>COUNT)throw Error('Use up to 20 captions per post.');
 return list.map(c=>{
  if(!c||typeof c.platform!=='string'||typeof c.text!=='string')throw Error('Each caption needs a platform and text.');
  const platform=c.platform.trim(),text=c.text.replace(/\r\n?/g,'\n');
  if(!platform||platform.length>60||!text.trim()||text.length>LIMIT)throw Error('Each caption needs a platform name (up to 60 characters) and caption text (up to 15,000 characters).');
  return {platform,text,public:c.public===true};
 });
}
function exposed(list){return clean(list).filter(c=>c.public).map(({platform,text})=>({platform,text}));}
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;}
async function copy(text){
 if(navigator.clipboard?.writeText)try{await navigator.clipboard.writeText(text);return;}catch{}
 const before=document.activeElement,field=el('textarea');field.value=text;field.readOnly=true;
 Object.assign(field.style,{position:'fixed',opacity:'0',left:'0',top:'0'});
 const container=document.querySelector('dialog[open]')||document.body;
 container.append(field);field.select();
 try{if(!document.execCommand('copy'))throw Error('Clipboard unavailable.');}
 finally{field.remove();before?.focus();}
}
function card(c){
 const block=el('section','caption-block'),head=el('header'),btn=el('button','button','Copy Caption'),feedback=el('small','caption-feedback');
 feedback.setAttribute('role','status');btn.type='button';btn.onclick=async()=>{try{await copy(c.text);feedback.textContent='Copied.';}catch{feedback.textContent='Select the caption text to copy it.';}};
 head.append(el('h4',null,c.platform),btn);const body=el('p','caption-copy',c.text);body.dir='auto';block.append(head,body,feedback);return block;
}
window.PlatformCaptions={clean,exposed,card,copy,LIMIT,COUNT};
})();
