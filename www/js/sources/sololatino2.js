import { SourceBase } from "../sourcebase.js";
export class SoloLatino2 extends SourceBase {
  constructor() {
    super();
    this.name = "sololatino2";
    this.baseUrl = "https://sololatino.net/";
    this.cookies = "";
  }

  /*async getCookies() {
    if(this.cookies == ""){
      this.cookies = await window.cfic(window.dec(), navigator.userAgent)
    }
    if(this.cookies.indexOf("cf_c") == -1){
      throw Error("No se pudo obtener el cookie necesaria");
    }
    return this.cookies;
  }*/

  parseCards(posts) {
    const seccion = [];
    for (let j = 0; j < posts.length; j++) {
      try {
        const path = posts[j].getElementsByTagName("a")[0].getAttribute("href");
        const image = posts[j].getElementsByTagName("img")[0];
        const name =
          posts[j].getElementsByClassName("card__title")[0].innerText;
        seccion.push({
          name: name,
          image: image.getAttribute("src"),
          path: this.name + "/getDescription/" + window.enc(path),
        });
      } catch (e) {} //pass
    }
    return seccion;
  }

  parseEp_card(posts) {
    const seccion = [];
    for (let j = 0; j < posts.length; j++) {
      try {
        const name = posts[j]
          .getElementsByClassName("ep-card__info")[0]
          .innerText.replace(/\s+/g, " ")
          .trim();
        const path = posts[j].getAttribute("href");
        const image = posts[j]
          .getElementsByTagName("img")[0]
          .getAttribute("src");
        seccion.push({
          name: name,
          image: image,
          path: this.name + "/getLinks/" + window.enc(path),
        });
      } catch (e) {} //pass
    }
    return seccion;
  }

  parseGenres(posts) {
    const genres = [];
    for (let i = 0; i < posts.length; i++) {
      try {
        genres.push({
          name: posts[i].innerText.replace(/\s+/g, " ").trim(),
          path:
            this.name + "/getMore/" + window.enc(posts[i].getAttribute("href")),
        });
      } catch (e) {}
    }
    return genres;
  }

  async getMore(after, onError, more, title = "") {
    let web = window.dec(more);
    if (web === "Homepage") {
      this.getFrontPage(after, onError);
      return;
    }
    let preLinks = [
      {
        name: "Home",
        image: "./images/home_nav.png",
        path: this.name + "/getMore/" + window.enc("Homepage"),
      },
    ];
    let posLinks = [];
    try {
      let page = 1;
      const cPage = web.match(/\d+$/);
      if (cPage) {
        page = parseInt(cPage[0]);
      }

      if (page > 1) {
        preLinks.push({
          name: "Pagina Anterior",
          image: "./images/prev_nav.png",
          path:
            this.name +
            "/getMore/" +
            window.enc(web.split("?")[0] + "?page=" + (page - 1)),
        });
      }
      posLinks.push({
        name: "Pagina siguiente",
        image: "./images/next_nav.png",
        path:
          this.name +
          "/getMore/" +
          window.enc(web.split("?")[0] + "?page=" + (page + 1)),
      });
      const data = await window.fGet(web, {Origin: "https://sololatino.net"});
      const doc = new DOMParser().parseFromString(data, "text/html");
      const posts = doc.getElementsByClassName("card");
      const seccion = this.parseCards(posts);
      after({
        [title]: preLinks.concat(seccion, posLinks),
      });
    } catch (error) {
      onError(error.toString());
    }
  }

  async getFrontPage(after, onError) {
    const sourceBase = await window.fGet(this.baseUrl, 
      {
        "User-Agent": navigator.userAgent,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "es-AR,es;q=0.8,en-US;q=0.9,en;q=0.7"
      });
    const doc = new DOMParser().parseFromString(sourceBase, "text/html");
    const secciones = doc.getElementsByTagName("section");
    const out = {};
    if (!secciones || secciones.length == 0) {
      onError("No se encontraron secciones");
      return;
    }

    for (let i = 0; i < secciones.length; i++) {
      const cname = secciones[i].getElementsByClassName("section-title")[0];
      if (!cname) continue;
      const post = secciones[i].getElementsByClassName("card");
      if (!post) continue;
      let more = null;
      const moreObject = secciones[i].querySelector(".text-xs");
      if (moreObject) {
        more = {
          name: moreObject.innerText,
          image: "./images/next_nav.png",
          path:
            this.name +
            "/getMore/" +
            window.enc(moreObject.getAttribute("href")),
        };
      }
      if (post.length == 0) {
        const post2 = secciones[i].getElementsByClassName("ep-card");
        if (!post2 || post2.length == 0) {
          const post3 = secciones[i].getElementsByClassName("genre-pill");
          if (!post3) continue;
          out[cname.innerText] = this.parseGenres(post3);
          continue;
        }
        out[cname.innerText] = this.parseEp_card(post2);
      } else {
        out[cname.innerText] = this.parseCards(post);
      }
      if (more) {
        out[cname.innerText].push(more);
      }
    }
    after(out);
  }

  async getSearch(after, onError, query) {
    try {
      const data = await window.fGet(
        "https://sololatino.net/api/search/suggest?q=" + query, {Accept: "*/*", Referer: "https://sololatino.net", Origin: "https://sololatino.net"}
      );
      const doc = JSON.parse(data);
      if (doc.length == 0) {
        onError("No se encontraron resultados");
        return;
      }
      const out = [];
      for(let i = 0; i < doc.length; i++){
        out.push({
          name: doc[i].title,
          image: doc[i].poster,
          path: this.name + "/getDescription/" + window.enc(doc[i].url)
        });
      }
      after(out);
    } catch (error) {
      onError(error);
    }
  }

  parseMovieDescription(doc, path) {
    const name = doc
      .getElementsByClassName("text-3xl")[0]
      .innerText.trim()
      .replace(/"/g, "´´");
    const image = doc.getElementsByClassName("w-44")[0].getAttribute("src");
    const description = doc.querySelector(
      "p.text-sm.leading-relaxed.mb-6",
    ).innerText;
    const genres = document.querySelectorAll("a.text-xs.rounded-full");
    let genText = "";
    for (let i = 0; i < genres.length; i++) {
      genText += genres[i].innerText + ", ";
    }
    genText = genText.slice(0, -2);
    const chapters = [
      {
        name: "Ver película",
        path: this.name + "/getLinks/" + path,
      },
    ];
    return {
      name: name,
      path: this.name + "/getDescription/" + path,
      image: image,
      items: [description, genText],
      chapters: chapters,
    };
  }

  paresSerieDescription(doc, path) {
    const name = doc.getElementsByClassName("w-44")[0].getAttribute("alt");
    const image = doc.getElementsByClassName("w-44")[0].getAttribute("src");
    const sinopsis = doc.querySelector(
      "p.text-sm.leading-relaxed.mb-5",
    ).innerText;
    const chapters = [];
    const chaptersObj = doc.getElementsByClassName("ep-item");
    for (let i = 0; i < chaptersObj.length; i++) {
      if (!chaptersObj[i].getAttribute("href")) continue;
      let pathParts = chaptersObj[i]
        .getAttribute("href")
        .replace(/-/g, " ")
        .split("/");
      const episode = window.toTitleCase(pathParts.pop());
      const season = window.toTitleCase(pathParts.pop());
      let title = "";
      if (chaptersObj[i].getElementsByClassName("text-sm").length > 0) {
        title =
          " - " +
          chaptersObj[i].getElementsByClassName("text-sm")[0].innerText.trim();
      }
      chapters.push({
        name: season + " - " + episode + title,
        path:
          this.name +
          "/getLinks/" +
          window.enc(chaptersObj[i].getAttribute("href")),
      });
    }
    return {
      name: name,
      path: this.name + "/getDescription/" + path,
      image: image,
      items: [sinopsis],
      chapters: chapters,
    };
  }

  async getDescription(after, onError, path) {
    try {
      const sourceBase = await window.fGet(window.dec(path), 
      {      
        "User-Agent": navigator.userAgent,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "es-AR,es;q=0.8,en-US;q=0.9,en;q=0.7",
        "Referer": "https://sololatino.net/"
      });
      const doc = new DOMParser().parseFromString(sourceBase, "text/html");
      if (doc.getElementsByClassName("badge-movie").length > 0) {
        after(this.parseMovieDescription(doc, path));
      } else if (doc.getElementsByClassName("badge-series").length > 0) {
        after(this.paresSerieDescription(doc, path));
      } else {
        //todo anime
      }
    } catch (error) {
      onError(error);
    }
  }

  async getLinks(after, onError, path) {
    try {
      let result = await window.fGet(dec(path),
      {
        "User-Agent": navigator.userAgent,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "es-AR,es;q=0.8,en-US;q=0.9,en;q=0.7",
        "Referer": "https://sololatino.net/"
      });
      let linkpage = window.getAllMatches(
              /data-server-url="([^"]+)/gm,
              result,
            );
      let links = [];
      for (let i = 0; i < linkpage.length; i++) {
        try {
          result = await window.fGet(linkpage[i][1], { Referer: this.baseUrl, Origin: "https://sololatino.net"});
          links = links.concat(await this.parseLinks(result, linkpage[i][1]));
        } catch (e) {}
      }

      if(linkpage.length == 0){
        linkpage = window.getAllMatches(
          /data-player-id="([^"]+)"\s+data-player-model="([^"]+)/gm,
          result,
        );
        for (let i = 0; i < linkpage.length; i++) {
          try {
            const nurl = JSON.parse(await window.fGet(`https://sololatino.net/api/player-url/${linkpage[i][2]}/${linkpage[i][1]}`, {Origin: "https://sololatino.net", Referer: this.baseUrl, Cookies: await this.getCookies(),}));
            result = await window.fGet(nurl.url, { Referer: this.baseUrl, Origin: "https://sololatino.net"})
            links = links.concat(await this.parseLinks(result, nurl.url));
          } catch (e) {}
        }
      }

      if(linkpage.length == 0){
        linkpage = window.getAllMatches(/data-player-token="(.+?)"/gm, result);
        for (let i = 0; i < linkpage.length; i++) {
          try {
            //const [header, data] = generarHeaders(linkpage[i][1]);
            //const cookies = await this.getCookies();
            //const cft = window.getFirstMatch(/XSRF-TOKEN=(\S+?);/gm, cookies);
            const nurl = JSON.parse(await window.fPost("https://sololatino.net/api/player-url", 
              {
              "User-Agent": navigator.userAgent,
              "Accept": "application/json",
              "Accept-Language": "es-AR,es;q=0.8,en-US;q=0.8,en;q=0.7",
              "Content-Type": "application/json",
              "X-XSRF-TOKEN": encodeURI(linkpage[i][1]), 
              "X-SL-Render": await X_SL_Render(linkpage[i][1]),
              "Origin": "https://sololatino.net",
              }, {t:linkpage[i][1]}));

            
            result = await window.fGet(nurl.url, {"User-Agent": navigator.userAgent, Referer: "https://sololatino.net", "Accept-Language": "en-US", Origin: "https://sololatino.net"});
            links = links.concat(await this.parseLinks(result, nurl.url));
          } catch (e) {}
        }
      }

      after(links);
    } catch (error) {
      onError(error);
    }
  }

  getLangInfo(ca) {
    switch (ca) {
      case "0":
        return "Lat";
      case "1":
        return "Esp";
      case "2":
        return "Sub";
      default:
        return "Otro";
    }
  }

  async parseLinks(htmlContent, web) {
    var parser = new DOMParser();
    var doc = parser.parseFromString(htmlContent, "text/html");
    var lis = doc.getElementsByTagName("li");
    let links = [];
    for (const link of lis) {
      try {
        if (link.hasAttribute("data-r")) {
          let linkd = atob(link.getAttribute("data-r"));
          if (linkd.indexOf("sypl.xyz")) {
            linkd = linkd.replace("sypl.xyz", "owodeuwu.xyz");
          }
          links.push(linkd);
        } else {
          var decoded = getFirstMatch(
            /\.php\?link=(.+?)&servidor=/gm,
            link.getAttribute("onclick"),
          );
          if (decoded) {
            links.push(
              atob(decoded) + "||info_" + this.getLangInfo(link.dataset.lang),
            );
          }
          try {
            links.push(
              [
                ...link
                  .getAttribute("onclick")
                  .matchAll(/go_to_playerVast\('(.+?)'/gm),
              ][0][1] +
                "||info_" +
                this.getLangInfo(link.dataset.lang),
            );
            links.push(
              atob(
                [
                  ...link
                    .getAttribute("onclick")
                    .matchAll(/go_to_playerVast\('(.+?)'/gm),
                ][0][1],
              ) +
                "||info_" +
                this.getLangInfo(link.dataset.lang),
            );
          } catch (e) {
            links.push(
              [
                ...link
                  .getAttribute("onclick")
                  .matchAll(/go_to_player\('(.+?)'/gm),
              ][0][1] +
                "||info_" +
                this.getLangInfo(link.dataset.lang),
            );
            links.push(
              atob(
                [
                  ...link
                    .getAttribute("onclick")
                    .matchAll(/go_to_player\('(.+?)'/gm),
                ][0][1],
              ) +
                "||info_" +
                this.getLangInfo(link.dataset.lang),
            );
          }
        }
      } catch (e) {} //continue
    }
    let jslinks = getFirstMatch(/dataLink = (\[.+?\]);/gm, htmlContent);
    if (jslinks) {
      let items = JSON.parse(jslinks);
      const LINK_CHALLENGE = window.getFirstMatch(/LINK_CHALLENGE = '(.+?)'/gm, htmlContent);
      const keyBytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(LINK_CHALLENGE + '6d07665b9850a0db')).then(hash => new Uint8Array(hash));
      for (let i = 0; i < items.length; i++) {
        let lang = items[i]["video_language"];
        for (let j = 0; j < items[i]["sortedEmbeds"].length; j++) {
          if (items[i]["sortedEmbeds"][j]["link"].indexOf("http") == -1)
            if (items[i]["sortedEmbeds"][j]["link"].indexOf(".") == -1) {
              const decrypted = await dod(items[i]["sortedEmbeds"][j]["link"], keyBytes);
              links.push(
                decrypted + "||info_" + lang,
              );
            } else {
              links.push(
                dcl3(items[i]["sortedEmbeds"][j]["link"]) + "||info_" + lang,
              );
            }
          else
            links.push(items[i]["sortedEmbeds"][j]["link"] + "||info_" + lang);
        }
      }
    }
    const t = window.getFirstMatch(/_t\s*=\s*'([^']+)/gm, htmlContent);
    if (t) {
      const baseURL = new URL(web).origin;
      const rt = extractRt(htmlContent);
      const _qc = window.getFirstMatch(/var _qc="(.+?)"/gm, htmlContent);
      const link_p = JSON.parse(await window.fPost(baseURL + "/s.php", 
        { "User-Agent": navigator.userAgent,
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          "Origin": baseURL,
        }, `a=1&tok=${t}&rt=${rt}&tk=`));

      const tk = _qh((rt||'')+'|clk|'+_qc);
      for(let key in Object.keys(link_p["langs_s"])){
        const keyname = Object.keys(link_p["langs_s"])[key];
        for(let i = 0; i < link_p["langs_s"][keyname].length; i++){
          links.push(window.enc(link_p["langs_s"][keyname][i][1] + "||" + web + "||" + t + "||" + rt + "||" + tk) + "sl_direct" + "||info_" + keyname +"(" + i + ")");
        }
      }
    } 
    return links;
  }
}

async function dod(link, keyBytes) {
    if (typeof link !== "string" || !link) return null;
    try {
        const raw = Uint8Array.from(atob(link), c => c.charCodeAt(0));
        const iv = raw.slice(0, 16);
        const ciphertext = raw.slice(16);
        const key = await crypto.subtle.importKey("raw", keyBytes, { name: "AES-CBC" }, false, ["decrypt"]);
        const decrypted = await crypto.subtle.decrypt({ name: "AES-CBC", iv }, key, ciphertext);
        return new TextDecoder().decode(decrypted).replace(/`/g, "").trim();
    } catch {
        return null;
    }
}

function dcl_old(el) {
  const bytes = CryptoJS.AES.decrypt(el, "Ak7qrvvH4WKYxV2OgaeHAEg2a5eh16vE");
  const dclk = bytes.toString(CryptoJS.enc.Utf8);
  return dclk;
}

function dcl3(edata) {
  const jdata = JSON.parse(window.dec(edata.split(".")[1]));
  return jdata.link;
}

async function decryptSingleAES(encryptedBase64, aesKey) {
    try {
        const raw = Uint8Array.from(atob(encryptedBase64), c => c.charCodeAt(0));
        const iv = raw.slice(0, 16);
        const ciphertext = raw.slice(16);
        const key = await crypto.subtle.importKey('raw', aesKey.slice(0, 32), { name: 'AES-CBC' }, false, ['decrypt']);
        const decrypted = await crypto.subtle.decrypt({ name: 'AES-CBC', iv: iv }, key, ciphertext);
        return new TextDecoder().decode(decrypted);
    } catch(e) {
        console.error('Error al descifrar el valor:', e);
        return null;
    }
}

function parsePowData(htmlContent){
  const data = {};
  data.POW_CHALLENGE = window.getFirstMatch(/const POW_CHALLENGE = '([^']+)/gm, htmlContent);
  data.POW_DIFFICULTY = window.getFirstMatch(/const POW_DIFFICULTY = (\d+)/gm, htmlContent);
  data.POW_SALT = window.getFirstMatch(/const POW_SALT = '([^']+)/gm, htmlContent);
  return data;
}

function _qh(s){var h=2166136261>>>0;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return (h>>>0).toString(16);}

async function solvePoWAndGetAesKey(data) {
    const challenge = data.POW_CHALLENGE;
    const difficulty = data.POW_DIFFICULTY;
    const salt = data.POW_SALT;
    const prefix = '0'.repeat(difficulty);
    
    let nonce = 0;
    const batchSize = 1000; // Lote controlado para no congelar la pestaña
    let aesKeyBytes = null;

    // Bucle para buscar el Nonce correcto sin bloquear la interfaz
    while (true) {
        let found = false;
        for (let i = 0; i < batchSize; i++) {
            const hash = await sha256(challenge + nonce);
            
            if (hash.startsWith(prefix)) {
                const keyHash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(challenge + nonce + salt));
                aesKeyBytes = new Uint8Array(keyHash);
                found = true;
                break;
            }
            nonce++;
        }

        if (found) break; // Si lo encontró, sale del bucle principal
        
        // Cede el control al navegador por 1ms para mantener la web fluida
        await new Promise(resolve => setTimeout(resolve, 1));
    }
    return aesKeyBytes;
}

function extractRt(scriptContent) {
    const qkMatch = scriptContent.match(/var\s+_qk\s*=\s*\[(.*?)\];/);
    if (!qkMatch) {
        throw new Error("No se encontró la definición de _qk en el script.");
    }
    const qk = JSON.parse(`[${qkMatch[1]}]`);
    return qk[1] + qk[3] + qk[0] + qk[2];
}

function dcl(
  encryptedLinkBase64,
  secretKey = "Ak7qrvvH4WKYxV2OgaeHAEg2a5eh16vE",
) {
  const encryptedData = CryptoJS.enc.Base64.parse(encryptedLinkBase64);
  const encryptedStr = CryptoJS.enc.Base64.stringify(encryptedData);

  const iv = encryptedData.words.slice(0, 4); //
  const encryptedBytes = encryptedData.words.slice(4); //

  const ivWordArray = CryptoJS.lib.WordArray.create(iv);
  const encryptedWordArray = CryptoJS.lib.WordArray.create(encryptedBytes);

  const decrypted = CryptoJS.AES.decrypt(
    { ciphertext: encryptedWordArray },
     CryptoJS.enc.Utf8.parse(secretKey),
    { iv: ivWordArray, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 },
  );
  const decryptedStr = decrypted.toString(CryptoJS.enc.Utf8);

  return decryptedStr;
}

function sha256(message) {

    // Rotación de bits hacia la derecha
    function rightRotate(value, amount) {
        return (value >>> amount) | (value << (32 - amount));
    }

    const POW = Math.pow;
    const TWO_32 = POW(2, 32);

    let hash = [];
    let constants = [];

    const messageLength = message.length;
    const originalBitLength = messageLength * 8;

    // Inicialización de las tablas SHA-256
    let primeCount = constants.length;
    const composite = {};

    for (let candidate = 2; primeCount < 64; candidate++) {

        if (!composite[candidate]) {

            // Marcar múltiplos del número primo
            for (let multiple = 0; multiple < 313; multiple += candidate) {
                composite[multiple] = candidate;
            }

            // Raíz cuadrada: primeros 32 bits fraccionarios
            hash[primeCount] =
                (POW(candidate, 0.5) * TWO_32) | 0;

            // Raíz cúbica: primeros 32 bits fraccionarios
            constants[primeCount] =
                (POW(candidate, 1 / 3) * TWO_32) | 0;

            primeCount++;
        }
    }

    // Agregar bit de terminación
    message += "\x80";

    // Rellenar hasta alcanzar 56 bytes módulo 64
    while (message.length % 64 !== 56) {
        message += "\x00";
    }

    // Convertir el mensaje a palabras de 32 bits
    let words = [];

    for (let i = 0; i < message.length; i++) {

        const charCode = message.charCodeAt(i);

        // Esta implementación solamente admite caracteres de 8 bits
        if (charCode >> 8) {
            return "";
        }

        words[i >> 2] |=
            charCode << ((3 - (i % 4)) * 8);
    }

    // Agregar longitud original del mensaje (64 bits)
    words[words.length] = originalBitLength / TWO_32 | 0;
    words[words.length] = originalBitLength;

    // Procesar bloques de 512 bits
    for (let offset = 0; offset < words.length;) {

        const block = words.slice(offset, offset += 16);

        const previousHash = hash;

        hash = hash.slice(0, 8);

        // 64 rondas de compresión SHA-256
        for (let i = 0; i < 64; i++) {

            const word15 = block[i - 15];
            const word2 = block[i - 2];

            const a = hash[0];
            const e = hash[4];

            // Función Sigma 1
            const sigma1 =
                rightRotate(e, 6) ^
                rightRotate(e, 11) ^
                rightRotate(e, 25);

            // Función de elección
            const choice =
                (e & hash[5]) ^
                (~e & hash[6]);

            // Expandir palabra del bloque
            const expandedWord =
                i < 16
                    ? block[i]
                    : (
                        block[i - 16] +
                        (
                            rightRotate(word15, 7) ^
                            rightRotate(word15, 18) ^
                            (word15 >>> 3)
                        ) +
                        block[i - 7] +
                        (
                            rightRotate(word2, 17) ^
                            rightRotate(word2, 19) ^
                            (word2 >>> 10)
                        )
                    ) | 0;

            block[i] = expandedWord;

            // Primer valor temporal
            const temp1 =
                hash[7] +
                sigma1 +
                choice +
                constants[i] +
                expandedWord;

            // Función Sigma 0
            const sigma0 =
                rightRotate(a, 2) ^
                rightRotate(a, 13) ^
                rightRotate(a, 22);

            // Función de mayoría
            const majority =
                (a & hash[1]) ^
                (a & hash[2]) ^
                (hash[1] & hash[2]);

            // Segundo valor temporal
            const temp2 = sigma0 + majority;

            // Actualizar estado
            hash = [
                (temp1 + temp2) | 0
            ].concat(hash);

            hash[4] = (hash[4] + temp1) | 0;
        }

        // Sumar el resultado del bloque al estado anterior
        for (let i = 0; i < 8; i++) {
            hash[i] = (hash[i] + previousHash[i]) | 0;
        }
    }

    // Convertir resultado a hexadecimal
    let result = "";

    for (let i = 0; i < 8; i++) {

        for (let j = 3; j >= 0; j--) {

            const byte = (hash[i] >> (j * 8)) & 255;

            result +=
                (byte < 16 ? "0" : "") +
                byte.toString(16);
        }
    }

    return result;
}


async function X_SL_Render(t) {
  if (!t || typeof t !== "string") return "";
  var s = Math.floor((Date.now() + (window._slOff || 0)) / 60000);
  return sha256(t + ":" + s + ":sololatino_render_shield_2026").substring(0, 16)
}


function generarHeaders(_0x1b){const _0x4a={a:window.dec("QWNjZXB0"),b:window.dec("YXBwbGljYXRpb24vanNvbg=="),c:window.dec("Q29udGVudC1UeXBl"),d:window.dec("WC1YU1JGLVRPS0VO"),e:window.dec("Q29va2ll"),f:window.dec("WFNSRi1UT0tFTj0="),g:window.dec("c29sb2xhdGlub25ldC1zZXNzaW9uPQ==")},_0x2c=encodeURIComponent(_0x1b);return[{[_0x4a.a]:_0x4a.b,[_0x4a.c]:_0x4a.b,[_0x4a.d]:_0x1b,[_0x4a.e]:`${_0x4a.f}${_0x2c}; ${_0x4a.g}${_0x2c}`},{t:_0x1b}];}