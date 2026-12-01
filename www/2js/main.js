import { getSource } from "../js/sources/sources.js";
import { getDDL, getName, getPreferer, setServerAsLast } from "../js/vservers/vserver.js";
import { SceneHome } from "./scene_home.js";
import { SceneDetails } from "./scene_details.js";
import { SceneSearch } from "./scene_search.js";
import { ScenePlayer } from "./scene_player.js";
import { SceneChange } from "./scene_change.js";
import { SceneSettings } from "./scene_settings.js";

//server id / name
window.sid, window.sn;
window.tease_menu = null;
window.menu = null;
window.lockMenu = true;
window.lockKeys = true;
let scene_container = null;
window.backScenePoll = [];
let backScenePH = [];
window.currentTitle = "";
window.currentChapter = "";
window.favorites = {};
window.recent = [];
window.resumes = {};

window.progress = {};

getSource("sololatino2").basicHeaders["User-Agent"] = "new";

let stopPropagationForKeys = (event) => {
  if (event != null) {
    event.stopPropagation();
    event.preventDefault();
  }
};

document.addEventListener("DOMContentLoaded", function () {
  let tvMode = localStorage.getItem("modotv");
  if (tvMode != null && !tvMode) {
    this.location = "http://" + window.location.hostname + ":8080/main.html";
    return;
  }
  window.serverHost = "http://" + window.location.hostname + ":8080/";
  try {
    window.favorites = JSON.parse(window.getStorageDefault("favorites", "[]"));
  } catch (e) {}
  try {
    window.recent = JSON.parse(window.getStorageDefault("recent"), "[]");
  } catch (e) {}
  try {
    window.progress = JSON.parse(window.getStorageDefault("progress", "{}"));
  } catch (e) {}
  loadResumes();
  loadSettings();
  let color = window.appSettings["--tint-color"];
  if (color) {
    document.documentElement.style.setProperty("--tint-color", color);
  }
  let lastServer = localStorage.getItem("lastServer");
  let lastServerName = localStorage.getItem("lastServerName");
  if (lastServer != null && lastServerName != null) {
    window.sid = lastServer;
    window.sn = lastServerName;
  } else {
    window.sid = "jkanime";
    window.sn = "JkAnime";
  }
  teaseMenu = document.getElementsByClassName("menu-tease")[0];
  menu = document.getElementsByClassName("menu")[0];
  scene_container = document.getElementById("main_scene");

  window.setScene(new SceneHome());
  //document.onkeydown =
  document.onkeyup = stopPropagationForKeys;
  document.onkeypress = stopPropagationForKeys;
});

//menu management
let teaseMenu = null,
  menu = null;
let optionsId = ["menu-home", "menu-search", "menu-change", "menu-settings"];
let selectedMenuIdx = 0,
  lastMenuOpened = 0;
let menuLock = false;
let currentScene = null;
let dialog = false;

window.menuManager = () => {
  menuLock = true;
  menu.classList.remove("menu-closed");
  teaseMenu.classList.add("menu-tease-only-icons");
  document.onkeydown = menu_nav;
};

window.lockKeyboard = () => {
  document.onkeydown = stopPropagationForKeys;
};

window.unlockKeyboard = () => {
  if (menuLock) {
    window.menuManager();
  } else if (dialog) {
    return;
  } else {
    window.changeKeyManager();
  }
};

let keyManager = (key) => {
  if (key != null && key.hasOwnProperty("preventDefault")) {
    key.preventDefault();
    key.stopPropagation();  
    //console.error(key.key);
  };
  currentScene.lastKeyManager(key);
};

window.changeKeyManager = () => {
  menuLock = false;
  menu.classList.add("menu-closed");
  teaseMenu.classList.remove("menu-tease-only-icons");
  if (backScenePoll.length > 0) {
    currentScene = backScenePoll[backScenePoll.length - 1];
  }
  document.onkeydown = keyManager;
  try {
    document.onkeydown(null);
  } catch (e) {}
};

let loadingDiv = null;
let timeOutLoadingId = null;
let timeOutCancelLoading = null;
const calcelLoad = (event) => {
  if (event == null) {
    return;
  }    
  stopPropagationForKeys(event);
  switch (event.key) {
      case "Enter":
      case "NumpadEnter":
      case "Space":
      case " ":
        backClick();
        window.onkeydown = stopPropagationForKeys
        break;
  }
}

window.showLoading = () => {
  if (window.lockKeys) {
    window.lockKeyboard();
  } else {
    window.lockKeys = true;
    return;
  }
  if (loadingDiv == null) {
    loadingDiv = document.createElement("div");
    loadingDiv.innerHTML =
      '<div class="lds-ring"><div></div><div></div><div></div><div></div></div>';
    loadingDiv.classList.add("loading_container");
    document.body.append(loadingDiv);
    timeOutCancelLoading = setTimeout(()=>{
      document.getElementById('loading-cancel-message').classList.remove('message-hide');
      window.onkeydown = calcelLoad
    }, 5000);
  } else {
    clearTimeout(timeOutLoadingId);
  }
};

window.hideLoading = () => {
  clearTimeout(timeOutCancelLoading);
  window.onkeydown = stopPropagationForKeys
  document.getElementById('loading-cancel-message').classList.add('message-hide');
  timeOutLoadingId = setTimeout(() => {
    window.unlockKeyboard();
    try {
      if (document.body.hasChildNodes(loadingDiv) && loadingDiv != null)
        document.body.removeChild(loadingDiv);
    } catch (e) {}
    loadingDiv = null;
  }, 250);
};

window.backClick = () => {
  if(window.cancelAllPetitions())return;
  if(!dialog){
    if(backScenePH.length > 0) popScene();
  }else{
    window.backScenePoll.pop();
    dialog = false;
    document.onkeydown = document.__selectPrekeydown;
    document.__selectPrekeydown = null;
    document.body.removeChild(document.__optionsDiv);
    window.hideLoading();
    window.changeKeyManager();
  }
}


window.setScene = (nScene) => {
  window.showLoading();
  try {
    if (nScene.full_menu) {
      //replace main escene
      backScenePoll.forEach((i) => {i.dispose()})
      backScenePoll = [];
      backScenePH.forEach((ph) => {
        document.body.removeChild(ph);
      });
      backScenePH = [];
      if (currentScene != null) {
        currentScene.dispose();
      }
      scene_container.innerHTML = nScene.body();
      currentScene = nScene;
      nScene.initBindings();
    } else {
      //add child to the back pool
      if (
        backScenePoll.length > 0 && //now allow pool 2 equals
        nScene.constructor.name ===
          backScenePoll[backScenePoll.length - 1].constructor.name
      ) {
        popScene();
      }
      showBack(true);
      let ph = document.createElement("div");
      ph.classList.add("backable_placeholder");
      ph.classList.add("over-search");
      ph.innerHTML = nScene.body();
      document.body.appendChild(ph);
      nScene.initBindings();
      backScenePH.push(ph);
      backScenePoll.push(nScene);
    }
  } catch (e) {}
  window.changeKeyManager();
};

let popScene = () => {
  if (backScenePoll.length > 1) {
    currentScene = backScenePoll[backScenePoll.length - 1];
  } else {
    document.title = "GEAn"
    currentScene = currentScene.parent;
    backMenuSwitch();
  }
  backScenePoll.pop().dispose();
  document.body.removeChild(backScenePH.pop());
  window.changeKeyManager();
};

let menu_nav = (event) => {
  if (event == null) {
    stopPropagationForKeys(event);
    window.tease_menu(true);
    return;
  }
  switch (event.key) {
    case 'ArrowUp':
      if (selectedMenuIdx > 0) {
        document
          .getElementById(optionsId[selectedMenuIdx - 1])
          .classList.add("menu-selected-from-up");
        document
          .getElementById(optionsId[selectedMenuIdx])
          .classList.remove("menu-selected-from-up");
        document
          .getElementById(optionsId[selectedMenuIdx])
          .classList.remove("menu-selected-from-down");
        selectedMenuIdx -= 1;
      }
      break;
    case 'ArrowDown':
      if (selectedMenuIdx < optionsId.length - 1) {
        document
          .getElementById(optionsId[selectedMenuIdx + 1])
          .classList.add("menu-selected-from-down");
        document
          .getElementById(optionsId[selectedMenuIdx])
          .classList.remove("menu-selected-from-up");
        document
          .getElementById(optionsId[selectedMenuIdx])
          .classList.remove("menu-selected-from-down");
        selectedMenuIdx += 1;
      }
      break;
    case "ArrowRight":
      window.changeKeyManager();
      teaseMenu.classList.remove("menu-tease-only-icons");
      menu.classList.add("menu-closed");
      keyManager(null);
      if (selectedMenuIdx > lastMenuOpened) {
        document
          .getElementById(optionsId[lastMenuOpened])
          .classList.add("menu-selected-from-up");
        document
          .getElementById(optionsId[selectedMenuIdx])
          .classList.remove("menu-selected-from-up");
        document
          .getElementById(optionsId[selectedMenuIdx])
          .classList.remove("menu-selected-from-down");
      } else if (selectedMenuIdx < lastMenuOpened) {
        document
          .getElementById(optionsId[lastMenuOpened])
          .classList.add("menu-selected-from-down");
        document
          .getElementById(optionsId[selectedMenuIdx])
          .classList.remove("menu-selected-from-up");
        document
          .getElementById(optionsId[selectedMenuIdx])
          .classList.remove("menu-selected-from-down");
      }
      selectedMenuIdx = lastMenuOpened;
      teaseMenu.classList.remove("menu-tease-only-icons");
      break;
    case "Enter":
    case "NumpadEnter":
    case "Space":
    case " ":
      window.debounce(() => {
        if (!currentScene.full_menu) {
          popScene();
          return;
        }
        if (selectedMenuIdx != lastMenuOpened) {
          switch (selectedMenuIdx) {
            case 0:
              window.setScene(new SceneHome());
              break;
            case 1:
              window.setScene(new SceneSearch());
              break;
            case 2:
              window.setScene(new SceneChange());
              break;
            case 3:
              window.setScene(new SceneSettings(window.appSettings));
              break;
          }
          lastMenuOpened = selectedMenuIdx;
          menu.classList.add("menu-closed");
        }
      }, "MENU_NAV");
  }
};

window.tease_menu = (show = true) => {
  if (show) {
    teaseMenu.classList.remove("menu-tease-disapear");
  } else {
    teaseMenu.classList.add("menu-tease-disapear");
  }
};

let backMenuSwitch = () => {
  let menues = document.getElementsByClassName("menu-item");
  let tease = document.getElementsByClassName("menu-item-tease");
  for (let i = 0; i < menues.length; i++) {
    if (menues[i].classList.contains("hide")) {
      menues[i].classList.remove("hide");
    } else {
      menues[i].classList.add("hide");
    }
  }
  for (let i = 0; i < tease.length; i++) {
    if (tease[i].classList.contains("hide")) {
      tease[i].classList.remove("hide");
    } else {
      tease[i].classList.add("hide");
    }
  }
};

let showBack = (status) => {
  let back = document.getElementById("menu-back");
  if (back.classList.contains("hide") != status) {
    return;
  }
  backMenuSwitch();
};

//globals functions
window.route = function (path, ppath = null) {
  let fpath = path.split("/");
  let server = getSource(fpath[0]);
  let action = fpath[1];
  let params;
  if (fpath.length == 3) {
    params = atob(fpath[2]);
  }
  if (action == "getFrontPage") {
    showLoading();
    document.title = "GEAn";
    server.getFrontPage(window.posServerClick, window.error);
    return;
  } else if (action == "getCategory") {
    //server.getCategory(params, posServerClick, error);
  } else if (action == "getDescription") {
    showLoading();
    document.title = window.currentTitle
    server.getDescription(
      (resp) => {
        window.setScene(new SceneDetails(resp, currentScene));
        hideLoading()
      },
      window.error,
      fpath[2]
    );
  } else if (action == "getLinks") {
    lockKeyboard();
    showLoading();
    server.getLinks(
      (linkList, subtitles = "") => {
        let best = getPreferer(linkList);
        let mask = (value) => {
          let secondMask = (value) => {
            if (window.appSettings["selected_player"] === "external" || window.appSettings["selected_player"] === "internal"){
                let vdata = value["video"].split("|||");
                let videoSrc = vdata[0];
                let isHls = vdata[0].indexOf(".m3u") != -1; 
                if (window.appSettings["cache"][0] && !isHls) {
                  if (videoSrc.indexOf("file/") !== -1) {
                    videoSrc = videoSrc.replace("file/", "cache/");
                  } else {
                    videoSrc = window.serverHost + "cache/" + enc(videoSrc);
                  }
                }
              let op = "view/";
              if(window.appSettings["selected_player"] === "internal"){
                op = "play/"
              }
              if(subtitles.length > 1){
                videoSrc = videoSrc + "||subtitle:" + subtitles;
              }
              hideLoading();
              unlockKeyboard();
              fetch(window.serverHost + op + window.enc(videoSrc))
                .then((response) => response.text())
                .then((result) => {
                  if (result.trim() != "ok") {
                    window.error(
                      "Error al abrir reproductor externo: \n" + result
                    );
                  }
                });                  
              return;
            }else{
              const videoPath = fpath[2];
              if (window.progress && window.progress[videoPath]) {
                const progressData = window.progress[videoPath];
                const resumeTime = progressData.time;
                const totalDuration = progressData.duration;
                if (totalDuration - resumeTime > 120) { // More than 2 minutes left
                  window.generateSelectorDialog(
                    (key, data) => {
                      if (key === 'resume') {
                        window.setScene(new ScenePlayer(value, best, currentScene, subtitles, videoPath, resumeTime));
                      } else {
                        window.setScene(new ScenePlayer(value, best, currentScene, subtitles, videoPath));
                      }
                    },
                    `Viste este video hasta ${new Date(resumeTime * 1000).toISOString().substr(11, 8)}. ¿Deseas continuar?`,
                    {
                      'Sí, continuar': 'resume',
                      'No, empezar desde el principio': 'start_over'
                    }
                  );
                  return;
                }
              }
              window.setScene(new ScenePlayer(value, best, currentScene, subtitles, videoPath));
            }
          };
          if (window.appSettings["res_select"][0]) {
            window.generateSelectorDialog(
              (key, data) => {
                value["video"] = key;
                secondMask(value);
              },
              "Selecciona la resolución preferida",
              value
            );
          } else {
            secondMask(value);
          }
        };
        let tryOtherOnError = (errorMessage) => {
          if (best.length > 1) {
            best.shift();
            getDDL(mask, tryOtherOnError, best[0]);
          } else {
            window.error(errorMessage);
          }
        };
        if (best.length > 0) {
          if (window.appSettings["vsource_select"][0]) {
            let names = {};
            best.forEach((link) => (names[getName(link)] = link));
            window.generateSelectorDialog(
              (key, data) => {
                setServerAsLast(key);
                best.splice(best.indexOf(key), 1);
                best.unshift(key);
                getDDL(mask, tryOtherOnError, best[0]);
              },
              "Elige el servidor de video preferido",
              names
            );
            return;
          }
          setServerAsLast(best[0]);
          getDDL(mask, tryOtherOnError, best[0]);
        } else {
          hideLoading()
          window.error("No supported servers");
        }
      },
      window.error,
      fpath[2]
    );
  } else if (action == "search") {
    showLoading();
    let term = document.getElementsByClassName("search__text")[0].value;
    server.getSearch(window.posSearch, window.error, term);
  } else if (action == "getMore") {
    try{
      currentScene.getMore(server, fpath[2]);
    }catch(e){
      hideLoading()
    }
  }
};

window.generateSelectorDialog = (
  postAction,
  title = "Elige una opcion",
  options = {}
) => {
  if(dialog){
    console.log("dialog already open");
    console.trace();
    return;
  }
  if (Object.keys(options).length <= 1) {
    //si hay solo una opcion se ejecuta directamente
    let key = Object.keys(options)[0];
    try{
    postAction(options[key], key);
    }catch(e){
      console.log("error on post dialog action " + e.message);
    }
    return;
  }

  dialog = true;
  window.backScenePoll.push("dialog");
  document.__selectPrekeydown = document.onkeydown;
  var div = document.createElement("div");
  let content =
    `<div class="option-selector">
                    <div class="option-selector-title">` +
    title +
    `</div>
                    <div class="option-selector-list">`;
  let id = 0;
  for (var key in options) {
    content +=
      '<div class="option-selector-list-item" id="os_'
      + id +
      '" data-info="' +
      window.enc(options[key]) +
      '">' +
      key +
      "</div>";
    id++;
  }
  content +=
    '</div><div class="option-selector-cancel" id="os_'
    + id +
    '"> Cancelar</div></div>';
  div.innerHTML = content;
  let lOSelected = div.getElementsByClassName("option-selector-list-item")[0];
  lOSelected.classList.add("selected");
  document.body.appendChild(div);
  let list = document.getElementsByClassName("option-selector-list")[0];
  document.__optionsDiv = div;
  window.hideLoading();
  document.onkeydown = (event) => {
    let cidx = parseInt(lOSelected.id.split("_")[1]);
    switch (event.key) {
      case 'ArrowUp':
        //up arrow
        if (cidx > 0) {
          cidx--;
          lOSelected.classList.remove("selected");
          lOSelected = document.getElementById("os_" + cidx);
          list.scrollTop = lOSelected.offsetTop - list.offsetTop;
          lOSelected.classList.add("selected");
        }
        break;
      case 'ArrowDown':
        //down arrow
        if (!lOSelected.classList.contains("option-selector-cancel")) {
          cidx++;
          lOSelected.classList.remove("selected");
          lOSelected = document.getElementById("os_" + cidx);
          list.scrollTop = lOSelected.offsetTop - list.offsetTop;
          lOSelected.classList.add("selected");
        }
        break
        case "Enter":
        case "NumpadEnter":
        case "Space":
        case " ":
          window.debounce(() => {
            window.backScenePoll.pop();
            document.onkeydown = document.__selectPrekeydown;
            document.__selectPrekeydown = null;
            document.body.removeChild(document.__optionsDiv);
            dialog = false;

            if (!lOSelected.classList.contains("option-selector-cancel")) {
              try{
                postAction(
                  window.dec(lOSelected.dataset["info"]),
                  lOSelected.innerHTML,
                );
              }catch(e){
                console.log("error on post dialog action " + e.message);
              }
            }else{
              console.log("dialog canceled by user");
              window.hideLoading();
              window.changeKeyManager();
            }
        },"DIALOG");
        break;
      }
  };
};

window.showToast = (message) => {
    const toastContainer = document.createElement("div");
    toastContainer.className = "alert-message-contianer";
    const toastMessage = document.createElement("div");
    toastMessage.className = "alert-message";
    toastMessage.innerHTML = message;
    toastContainer.appendChild(toastMessage);
    document.body.appendChild(toastContainer);
  
    setTimeout(() => {
      toastContainer.style.opacity = '0';
      setTimeout(() => {
        if (toastContainer.parentNode === document.body) {
            document.body.removeChild(toastContainer);
        }
      }, 500);
    }, 3000);
  };

window.error = (error_message, showAlert = true) => {
  console.error(error_message);
  if(showAlert){
    window.showToast(error_message);
    window.hideLoading();
  }
  //TODO: Error
  //loading.style.visibility = 'hidden';
};

window.requestFullScreen = function (elem) {
  try {
    if (elem.requestFullscreen) {
      elem.requestFullscreen();
    } else if (elem.mozRequestFullScreen) {
      elem.mozRequestFullScreen();
    } else if (elem.webkitRequestFullScreen) {
      elem.webkitRequestFullScreen();
    } else if (elem.msRequestFullscreen) {
      elem.msRequestFullscreen();
    }
  } catch (err) {} //ignore
};

window.exitFullScreen = function () {
  const document = window.document;
  if (document.exitFullscreen) {
    document.exitFullscreen();
  } else if (document.webkitExitFullscreen) {
    document.webkitExitFullscreen();
  } else if (document.mozCancelFullScreen) {
    document.mozCancelFullScreen();
  } else if (document.msExitFullscreen) {
    document.msExitFullscreen();
  }
};

window.getStorageDefault = function (key, defa) {
  let val = localStorage.getItem(key);
  if (val == null) {
    val = defa;
    localStorage.setItem(key, val);
  }
  if (val == "true") {
    return true;
  } else if (val == "false") {
    return false;
  }
  return val;
};

window.indexOfProperty = function (array, property, value) {
  return array
    .map(function (x) {
      return x[property];
    })
    .indexOf(value);
};

window.getFirstMatch = function (regex, str) {
  var m = regex.exec(str);
  if (m == null) {
    return "";
  }
  return m[1];
};

window.getAllMatches = function (regex, str) {
  return [...str.matchAll(regex)];
};

window.markViewed = function (e, spath, path) {
  let vc = [];
  try {
    vc = JSON.parse(localStorage.getItem(spath));
    if (vc == null) {
      vc = [];
    }
  } catch (error) {}
  const index = vc.indexOf(path);
  if (index > -1) {
    // Si ya existe, lo removemos para volver a agregarlo al final.
    vc.splice(index, 1);
  }
  if (e != null) {
    e.classList.add("viewed");
  }
  vc.push(path);
  localStorage.setItem(spath, JSON.stringify(vc));
};

function loadResumes() {
  window.resumes = JSON.parse(window.getStorageDefault("resumes", "{}"));
  Object.keys(window.resumes).forEach((key) => {
    if (window.resumes[key] == "Sin sinopsis por el momento") {
      delete window.resumes[key];
    }
  });
}

function loadSettings() {
  let settings = {
    lockfronpage: [false, "Bloquear pagina principal."],
    fullscreen: [
        true,
        "Iniciar video en pantalla completa. (si el navegador no lo bloquea).",
      ],
    autoplay: [
        true,
        "Reproducir automaticamente al abrir video.",
      ],
    res_select: [
      false,
      "Dejarme elegir la resolución antes de abrir el video.",
    ],
    vsource_select: [
      true,
      "Dejarme elegir el servidor de video antes de abrir el video.",
    ],
    cache: [
      false,
      "Usar cache de video en disco (solo pc/firefx, necesita espacio disponible en disco)",
    ],
    srecent:[
      true,
      "No recomendado desactivar",
    ],
    /*useBlob: [
      false,
      "Usar cache blob (usa mucha memoria y hay que esperar la carga, pero despues no se corta)",
    ],*/
    "--tint-color": null,
    modo_tv: true,
    selected_player: "html"
  };
  let storedSettings = null;
  try {
    storedSettings = JSON.parse(localStorage.getItem("settings"));
  } catch (e) {}
  if (storedSettings == null) {
    //first time no changes
    storedSettings = settings;
  } else if (
    Object.keys(storedSettings).length != Object.keys(settings).length
  ) {
    //need to update settings
    let newSettings = {};
    Object.keys(settings).forEach((key) => {
      if (key in storedSettings) {
        newSettings[key] = storedSettings[key];
      } else {
        newSettings[key] = settings[key];
      }
    });
    storedSettings = newSettings;
  }
  storedSettings["modo_tv"] = window.getStorageDefault("modo_tv", "true");
  window.appSettings = storedSettings;
}

window.saveFavorites = () => {
  if (window.favorites != null) {
    localStorage.setItem("favorites", JSON.stringify(window.favorites));
  } else {
    window.favorites = [];
  }
};

window.saveProgress = () => {
  if (window.progress != null) {
    const progressKeys = Object.keys(window.progress);
    if (progressKeys.length > 100) {
      const sorted = Object.entries(window.progress).sort(([,a],[,b]) => b.lastWatched - a.lastWatched);
      const sliced = sorted.slice(0, 100);
      window.progress = Object.fromEntries(sliced);
    }
    localStorage.setItem("progress", JSON.stringify(window.progress));
  } else {
    window.progress = {};
  }
};

window.getSettingsDefault = (key, defaultValue) => {
  if (Object.keys(window.appSettings).includes(key)) {
    return window.appSettings[key];
  }
  return defaultValue;
};