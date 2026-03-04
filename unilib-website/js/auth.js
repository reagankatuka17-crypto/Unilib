// Shared auth checks for root and admin pages.
function checkAuth() {
    firebase.auth().onAuthStateChanged((user) => {
        const currentPage = window.location.pathname;
        const userType = sessionStorage.getItem('userType');
        const isAdminPage = currentPage.includes('/admin/');

        const isPublicPage = currentPage.includes('login.html') ||
            currentPage.includes('register.html') ||
            currentPage.endsWith('/index.html') ||
            currentPage.endsWith('/admin/index.html');

        if (!user) {
            if (!isPublicPage) {
                window.location.href = isAdminPage ? 'login.html' : 'login.html';
            }
            return;
        }

        if (currentPage.includes('login.html') || currentPage.includes('register.html')) {
            if (userType === 'admin') {
                window.location.href = isAdminPage ? 'dashboard.html' : 'admin/dashboard.html';
            } else {
                window.location.href = isAdminPage ? '../dashboard.html' : 'dashboard.html';
            }
            return;
        }

        if (isAdminPage && userType !== 'admin') {
            window.location.href = '../dashboard.html';
        }
    });
}

function logout() {
    firebase.auth().signOut()
        .then(() => {
            sessionStorage.clear();
            const isAdminPage = window.location.pathname.includes('/admin/');
            window.location.href = isAdminPage ? 'login.html' : 'login.html';
        })
        .catch((error) => {
            console.error('Logout error:', error);
            alert('Error logging out: ' + error.message);
        });
}

document.addEventListener('DOMContentLoaded', checkAuth);
