const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

// Trigger when admin document is created
exports.onAdminCreated = functions.firestore
    .document('admins/{adminId}')
    .onCreate(async (snap, context) => {
        const newAdmin = snap.data();
        const creatorId = newAdmin.createdBy || 'system';
        
        // Log admin creation for audit
        await admin.firestore().collection('auditLogs').add({
            action: 'ADMIN_CREATED',
            adminId: context.params.adminId,
            createdBy: creatorId,
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            details: newAdmin
        });
    });

// Bootstrap first superadmin securely using a server-side setup key.
exports.bootstrapFirstAdmin = functions.https.onCall(async (data, context) => {
    if (context.auth) {
        throw new functions.https.HttpsError(
            'failed-precondition',
            'Sign out before running initial setup.'
        );
    }

    const setupKey = (data?.setupKey || '').trim();
    const email = (data?.email || '').trim().toLowerCase();
    const password = data?.password || '';
    const fullName = (data?.fullName || '').trim();
    const role = data?.role || 'superadmin';

    const cfg = functions.config();
    const expectedKey = process.env.UNILIB_SETUP_KEY || (cfg.unilib && cfg.unilib.setup_key);
    if (!expectedKey || setupKey !== expectedKey) {
        throw new functions.https.HttpsError('permission-denied', 'Invalid setup key.');
    }

    if (!email || !password || !fullName) {
        throw new functions.https.HttpsError('invalid-argument', 'Missing required fields.');
    }

    const adminsSnapshot = await admin.firestore().collection('admins').limit(1).get();
    if (!adminsSnapshot.empty) {
        throw new functions.https.HttpsError('already-exists', 'Initial setup already completed.');
    }

    const setupDoc = await admin.firestore().collection('system').doc('setup').get();
    if (setupDoc.exists && setupDoc.data().completed === true) {
        throw new functions.https.HttpsError('already-exists', 'Initial setup already completed.');
    }

    try {
        const user = await admin.auth().createUser({
            email,
            password,
            displayName: fullName
        });

        await admin.firestore().collection('admins').doc(user.uid).set({
            email,
            fullName,
            role: role === 'editor' ? 'editor' : 'superadmin',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            createdBy: 'bootstrap-function',
            isActive: true
        });

        await admin.firestore().collection('system').doc('setup').set({
            completed: true,
            completedAt: admin.firestore.FieldValue.serverTimestamp(),
            completedBy: user.uid
        }, { merge: true });

        return { success: true, uid: user.uid };
    } catch (error) {
        throw new functions.https.HttpsError('internal', error.message);
    }
});

// Secure function to create admin (call from setup page)
exports.createAdmin = functions.https.onCall(async (data, context) => {
    // Check if caller is authenticated
    if (!context.auth) {
        throw new functions.https.HttpsError(
            'unauthenticated', 'You must be logged in');
    }
    
    // Check if caller is superadmin
    const callerDoc = await admin.firestore()
        .collection('admins').doc(context.auth.uid).get();
    
    if (!callerDoc.exists || callerDoc.data().role !== 'superadmin') {
        throw new functions.https.HttpsError(
            'permission-denied', 'Only superadmins can create new admins');
    }
    
    const { email, password, fullName, role } = data;
    
    try {
        // Create user in Auth
        const user = await admin.auth().createUser({
            email,
            password,
            displayName: fullName
        });
        
        // Create admin document
        await admin.firestore().collection('admins').doc(user.uid).set({
            email,
            fullName,
            role: role || 'editor',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            createdBy: context.auth.uid,
            isActive: true
        });
        
        return { success: true, uid: user.uid };
        
    } catch (error) {
        throw new functions.https.HttpsError('internal', error.message);
    }
});
