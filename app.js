const $=s=>document.querySelector(s);
const workspace=$("#workspace"), canvas=$("#preview"), ctx=canvas.getContext("2d");
let image=null, mode="resize", resultUrl=null, originalName="image";
$("#year").textContent=new Date().getFullYear();

function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)}
function setMode(next){
  mode=next; workspace.hidden=false; $("#tool-title").textContent={resize:"Photo Resizer",compress:"Image Compressor",passport:"Passport Photo Sheet",pdf:"Image to PDF",card:"Card Crop"}[mode];
  $("#quality-wrap").hidden=mode==="resize"||mode==="passport";
  $("#copies-wrap").hidden=mode!=="passport";
  $("#width").value=mode==="passport"?120:(mode==="card"?1011:300);$("#height").value=mode==="passport"?140:(mode==="card"?638:300);
  workspace.scrollIntoView({behavior:"smooth",block:"start"});
}
document.querySelectorAll("[data-tool]").forEach(b=>b.addEventListener("click",()=>setMode(b.dataset.tool)));
document.querySelectorAll(".coming").forEach(b=>b.addEventListener("click",()=>toast("This tool will be added in the next version.")));
$("#close-tool").addEventListener("click",()=>workspace.hidden=true);
$("#file-input").addEventListener("change",e=>loadFile(e.target.files[0]));
$("#drop-area").addEventListener("dragover",e=>{e.preventDefault();e.currentTarget.style.borderColor="#2878e5"});
$("#drop-area").addEventListener("dragleave",e=>e.currentTarget.style.borderColor="#d7e1ed");
$("#drop-area").addEventListener("drop",e=>{e.preventDefault();e.currentTarget.style.borderColor="#d7e1ed";loadFile(e.dataTransfer.files[0])});
$("#quality").addEventListener("input",e=>$("#quality-value").textContent=e.target.value+"%");
function loadFile(file){
  if(!file||!file.type.startsWith("image/")){toast("Please choose a valid image file.");return}
  const reader=new FileReader();reader.onload=()=>{image=new Image();image.onload=()=>{originalName=file.name.replace(/\.[^.]+$/,"");$("#file-name").textContent=file.name;$("#controls").hidden=false;$("#width").value=image.naturalWidth;$("#height").value=image.naturalHeight;drawContain(image);$("#status").textContent=`Original: ${image.naturalWidth} × ${image.naturalHeight}px`;$("#download").disabled=true};image.src=reader.result};reader.readAsDataURL(file)
}
function drawContain(img){ctx.clearRect(0,0,canvas.width,canvas.height);const scale=Math.min(canvas.width/img.width,canvas.height/img.height);const w=img.width*scale,h=img.height*scale;ctx.drawImage(img,(canvas.width-w)/2,(canvas.height-h)/2,w,h)}
function makeCanvas(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;return c}
$("#process").addEventListener("click",()=>{
  if(!image){toast("Choose an image first.");return}
  const w=Math.max(1,Math.min(10000,Number($("#width").value)||300));
  const h=Math.max(1,Math.min(10000,Number($("#height").value)||300));
  let out;
  if(mode==="passport"){
    const copies=Math.max(1,Math.min(30,Number($("#copies").value)||6));
    const cellW= Math.max(1,w),cellH=Math.max(1,h),cols=2,rows=Math.ceil(copies/cols),gap=18,pad=24;
    out=makeCanvas(pad*2+cols*cellW+(cols-1)*gap,pad*2+rows*cellH+(rows-1)*gap);
    const o=out.getContext("2d");o.fillStyle="#fff";o.fillRect(0,0,out.width,out.height);
    for(let i=0;i<copies;i++){const x=pad+(i%cols)*(cellW+gap),y=pad+Math.floor(i/cols)*(cellH+gap);o.drawImage(image,x,y,cellW,cellH)}
  }else{
    out=makeCanvas(w,h);
    const o=out.getContext("2d");
    if(mode==="card"){
      // Center-crop to standard ID-card proportions (85.6 × 54 mm).
      const targetRatio=w/h, sourceRatio=image.naturalWidth/image.naturalHeight;
      let sx=0,sy=0,sw=image.naturalWidth,sh=image.naturalHeight;
      if(sourceRatio>targetRatio){sw=image.naturalHeight*targetRatio;sx=(image.naturalWidth-sw)/2;}
      else{sh=image.naturalWidth/targetRatio;sy=(image.naturalHeight-sh)/2;}
      o.drawImage(image,sx,sy,sw,sh,0,0,w,h);
    }else{
      o.drawImage(image,0,0,w,h);
    }
  }
  const quality=Number($("#quality").value)/100;
  const mime=mode==="pdf"?"image/jpeg":"image/jpeg";
  resultUrl=out.toDataURL(mime,quality);
  drawContain(out);$("#status").textContent=`Ready: ${out.width} × ${out.height}px`;
  $("#download").disabled=false;toast("Your file is ready.");
});
$("#download").addEventListener("click",()=>{
  if(!resultUrl)return;
  if(mode==="pdf"){
    const win=window.open("","_blank");
    if(!win){toast("Allow pop-ups to create your PDF.");return}
    win.document.write(`<html><head><title>MS Digital Point PDF</title><style>@page{margin:10mm}body{margin:0}img{width:100%;height:auto;object-fit:contain}</style></head><body><img src="${resultUrl}" onload="setTimeout(()=>window.print(),300)"></body></html>`);
    win.document.close();return;
  }
  const a=document.createElement("a");a.href=resultUrl;a.download=`${originalName}-${mode}.jpg`;a.click();
});
$("#reset").addEventListener("click",()=>{image=null;resultUrl=null;$("#file-input").value="";$("#file-name").textContent="";$("#controls").hidden=true;ctx.clearRect(0,0,canvas.width,canvas.height);$("#status").textContent="Your preview will appear here.";toast("Reset complete.")});
