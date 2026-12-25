import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Phone, PhoneOff, Mic, MicOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { audioCallsQuery, createAudioCall, updateAudioCall } from "@/lib/data";
import { setCallBubbleState } from "@/lib/call-bubble";

async function completeIce(pc: RTCPeerConnection) {
 if(pc.iceGatheringState === "complete") return;
 await new Promise<void>((resolve,reject)=>{
 const timer=window.setTimeout(()=>{pc.removeEventListener("icegatheringstatechange",changed);if(pc.localDescription?.sdp.includes("a=candidate:"))resolve();else reject(new Error("Bağlantı adresleri alınamadı"));},5000);
 function changed(){if(pc.iceGatheringState==="complete"){window.clearTimeout(timer);pc.removeEventListener("icegatheringstatechange",changed);resolve();}}
 pc.addEventListener("icegatheringstatechange",changed);
 });
}
/** `autoStart` rings the other player as soon as the screen opens (used by the call button on profiles). */
export function AudioCall({meId,otherId,autoStart=false,onAutoStarted}:{meId:string;otherId:string;autoStart?:boolean;onAutoStarted?:()=>void}){
 const client=useQueryClient();const {data:call,isSuccess}=useQuery(audioCallsQuery(meId,otherId));const auto=useRef(false);const peer=useRef<RTCPeerConnection|null>(null);const stream=useRef<MediaStream|null>(null);const audio=useRef<HTMLAudioElement|null>(null);const [busy,setBusy]=useState(false);const [state,setState]=useState("");const [muted,setMuted]=useState(false);
 function cleanup(){peer.current?.close();peer.current=null;stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;setMuted(false);}
 useEffect(()=>()=>{peer.current?.close();stream.current?.getTracks().forEach(t=>t.stop());},[]);
 useEffect(()=>{if(!call){cleanup();setState("");return;}if(call.answer&&peer.current&&!peer.current.remoteDescription){void peer.current.setRemoteDescription({type:"answer",sdp:call.answer}).catch(()=>{cleanup();setState("Bağlantı kurulamadı");});}},[call?.id,call?.answer,call?.status]);
 useEffect(()=>{const active=Boolean(call&&(call.status==="ringing"||call.status==="accepted"));setCallBubbleState(active,`/mesajlar/${otherId}`);return()=>{setCallBubbleState(false);};},[call?.id,call?.status,otherId]);
 async function prepare(){
 cleanup();const media=await navigator.mediaDevices.getUserMedia({audio:true});stream.current=media;
 const pc=new RTCPeerConnection({iceServers:[{urls:"stun:stun.l.google.com:19302"}]});peer.current=pc;
 media.getTracks().forEach(track=>pc.addTrack(track,media));
 pc.ontrack=e=>{if(audio.current){audio.current.srcObject=e.streams[0]??new MediaStream([e.track]);void audio.current.play().catch(()=>setState("Sesi başlatmak için oynat düğmesine dokun"));}};
 pc.onconnectionstatechange=()=>{setState(pc.connectionState==="connected"?"Arama bağlı":pc.connectionState==="failed"?"Bu ağda bağlantı kurulamadı":"Bağlanıyor…");};return pc;
 }
 async function start(){setBusy(true);try{const pc=await prepare();await pc.setLocalDescription(await pc.createOffer());await completeIce(pc);const sdp=pc.localDescription?.sdp;if(!sdp)throw new Error("Arama teklifi alınamadı");await createAudioCall(meId,otherId,sdp);setState("Aranıyor…");await client.invalidateQueries({queryKey:["audio-calls"]});}catch(e){cleanup();toast.error(e instanceof Error?e.message:"Mikrofon açılamadı");}finally{setBusy(false);}}
 async function accept(){if(!call)return;setBusy(true);try{const pc=await prepare();await pc.setRemoteDescription({type:"offer",sdp:call.offer});await pc.setLocalDescription(await pc.createAnswer());await completeIce(pc);const sdp=pc.localDescription?.sdp;if(!sdp)throw new Error("Arama yanıtı alınamadı");await updateAudioCall(call.id,"accepted",sdp);await client.invalidateQueries({queryKey:["audio-calls"]});}catch(e){cleanup();toast.error(e instanceof Error?e.message:"Arama yanıtlanamadı");}finally{setBusy(false);}}
 async function end(decline=false){if(!call)return;setBusy(true);try{await updateAudioCall(call.id,decline?"declined":"ended");cleanup();await client.invalidateQueries({queryKey:["audio-calls"]});}catch{toast.error("Arama kapatılamadı");}finally{setBusy(false);}}
 useEffect(()=>{if(!autoStart||auto.current||!isSuccess)return;auto.current=true;onAutoStarted?.();if(!call)void start();},[autoStart,isSuccess]);
 return <section aria-label="Canlı sesli arama" className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
 {!call?<Button size="sm" variant="ghost" disabled={busy} onClick={()=>void start()}><Phone/>Sesli ara</Button>:<><span className="min-w-0 flex-1 text-xs">{call.status==="ringing"?(call.recipient_id===meId?"Gelen sesli arama":"Aranıyor…"):state||"Bağlanıyor…"}</span>{call.status==="ringing"&&call.recipient_id===meId?<Button size="sm" disabled={busy} onClick={()=>void accept()}><Phone/>Yanıtla</Button>:null}<Button size="icon" variant="ghost" aria-label="Mikrofonu aç veya kapat" onClick={()=>{const next=!muted;stream.current?.getAudioTracks().forEach(t=>t.enabled=!next);setMuted(next);}}>{muted?<MicOff/>:<Mic/>}</Button><Button size="icon" variant="destructive" disabled={busy} aria-label="Aramayı bitir" onClick={()=>void end(call.status==="ringing"&&call.recipient_id===meId)}><PhoneOff/></Button></>}
 <audio ref={audio} autoPlay controls className={call?.status==="accepted"?"h-8 max-w-full":"hidden"}/>
 </section>;
}
