// V2 local demo: localhost only; never uses the production project.
const VC_LOCAL_DEMO = ['localhost','127.0.0.1'].includes(location.hostname);
const FIREBASE_CONFIG = VC_LOCAL_DEMO ? {
 apiKey:'demo-api-key',authDomain:'demo-value-procurement.firebaseapp.com',projectId:'demo-value-procurement',storageBucket:'demo-value-procurement.appspot.com',appId:'1:123:web:demo'
} : {
 apiKey:'YOUR_TEST_API_KEY',authDomain:'YOUR_TEST_AUTH_DOMAIN',projectId:'YOUR_TEST_PROJECT_ID',storageBucket:'YOUR_TEST_STORAGE_BUCKET',messagingSenderId:'YOUR_TEST_SENDER_ID',appId:'YOUR_TEST_APP_ID'
};
function vcConnectLocalEmulators(){
 if(!VC_LOCAL_DEMO)return;
 firebase.auth().useEmulator('http://127.0.0.1:9099',{disableWarnings:true});
 firebase.firestore().useEmulator('127.0.0.1',8080);
 if(typeof firebase.storage==='function')firebase.storage().useEmulator('127.0.0.1',9199);
}
