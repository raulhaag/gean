
import { VideoServer } from "./videoserver.js";
export class Vimeos extends VideoServer {
    constructor() {
      super();
    }
    name(){
        return "Vimeos";
    }
    async getDDL(after, onError, web) {
        try{
            const urlw = new URL(web);
            const headers = { "User-Agent": window.navigator.userAgent};
            const result = await window.fGet(web, headers);
            const values = window.getAllMatches(/<input type=[^>]+ name="(.+?)" value="(.+?)"/gm, result)
            let pvalue = "";
            for(let i = 0; i < values.length; i++){
                pvalue += values[i][1] + "=" + values[i][2] + "&"; 
            }
            pvalue = pvalue.substring(0, pvalue.length -1);
            const rpost = await window.fPost(web, { "User-Agent": window.navigator.userAgent, Referer:web, Origin:"https://vimeos.net", "Content-Type": "application/x-www-form-urlencoded"}, pvalue);
            //const res = window.__unpack(rpost);
            const dlink = window.getFirstMatch(/"url":"(.+?)"/gm, rpost);
            const cred = window.getFirstMatch(/"credential":"(.+?)"/gm,rpost);
            after({"video": window.serverHost + "m3u8/" + window.enc(dlink) + "/" + window.enc(JSON.stringify({"User-Agent": window.navigator.userAgent, "Referer": urlw.protocol + "//" +urlw.hostname, "origin": urlw.origin, "X-XVS-Playback":cred}))  + "/maskfile.m3u8", "direct": dlink, "proxy": window.serverHost + "m3u8/" + window.enc(dlink) + "/" + window.enc(JSON.stringify({"User-Agent": window.navigator.userAgent, "Referer": urlw.protocol + "//" +urlw.hostname, "origin": urlw.origin}))  + "/maskfile.m3u8"});
        }catch(e){
            onError(e);
        }
    }
    can(www){
        if(www.indexOf("vimeos") != -1){
            return true;
        }
        return false;
    }
}