"use client";
import {useEffect} from "react";
export default function ServiceWorkerRegistration(){useEffect(()=>{if("serviceWorker" in navigator){navigator.serviceWorker.register("/sw.js").catch(error=>console.error("CINÉMONDE service worker:",error));}},[]);return null;}