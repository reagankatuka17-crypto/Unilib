// Your Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDY55P1R0887-nF2bnqus-svtk02jZoix4",
    authDomain: "unilib-cbu-958c6.firebaseapp.com",
    projectId: "unilib-cbu-958c6",
    storageBucket: "unilib-cbu-958c6.firebasestorage.app",
    messagingSenderId: "1025593886960",
    appId: "1:1025593886960:web:045ed09d78ff26cf451a35"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize services
const auth = firebase.auth();
const db = firebase.firestore();
const storage = (typeof firebase.storage === 'function') ? firebase.storage() : null;

// Make available globally
window.db = db;
window.auth = auth;
window.storage = storage;
