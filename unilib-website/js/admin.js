// Shared mobile behavior for admin pages with sidebars.
(function () {
    function initAdminMobileNav() {
        var layout = document.querySelector('.min-h-screen.flex');
        if (!layout) return;

        var sidebar = layout.querySelector('.w-64.bg-white.shadow-lg');
        var main = layout.querySelector('.flex-1');
        var header = main ? main.querySelector('header') : null;
        if (!sidebar || !main || !header) return;

        if (!document.getElementById('admin-mobile-style')) {
            var style = document.createElement('style');
            style.id = 'admin-mobile-style';
            style.textContent = [
                '@media (max-width: 767px) {',
                '  #adminSidebar {',
                '    position: fixed;',
                '    top: 0;',
                '    left: 0;',
                '    width: 16rem;',
                '    height: 100vh;',
                '    z-index: 50;',
                '    transform: translateX(-100%);',
                '    transition: transform .2s ease;',
                '  }',
                '  #adminSidebar.sidebar-open { transform: translateX(0); }',
                '  #adminOverlay {',
                '    position: fixed;',
                '    inset: 0;',
                '    background: rgba(0, 0, 0, 0.4);',
                '    z-index: 40;',
                '    display: none;',
                '  }',
                '  #adminOverlay.overlay-open { display: block; }',
                '  .ml-64 { margin-left: 0 !important; }',
                '  .left-64 { left: 0 !important; }',
                '}'
            ].join('');
            document.head.appendChild(style);
        }

        sidebar.id = 'adminSidebar';

        var overlay = document.getElementById('adminOverlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'adminOverlay';
            document.body.appendChild(overlay);
        }

        var toggleBtn = document.getElementById('adminMenuToggle');
        if (!toggleBtn) {
            toggleBtn = document.createElement('button');
            toggleBtn.id = 'adminMenuToggle';
            toggleBtn.type = 'button';
            toggleBtn.className = 'md:hidden mr-3 text-gray-700 hover:text-blue-900';
            toggleBtn.setAttribute('aria-label', 'Open menu');
            toggleBtn.innerHTML = '<i class="fas fa-bars"></i>';

            var heading = header.querySelector('h2');
            if (heading) {
                var leftWrap = document.createElement('div');
                leftWrap.className = 'flex items-center';
                heading.parentNode.insertBefore(leftWrap, heading);
                leftWrap.appendChild(toggleBtn);
                leftWrap.appendChild(heading);
            } else {
                header.insertBefore(toggleBtn, header.firstChild);
            }
        }

        function closeSidebar() {
            sidebar.classList.remove('sidebar-open');
            overlay.classList.remove('overlay-open');
        }

        function openSidebar() {
            sidebar.classList.add('sidebar-open');
            overlay.classList.add('overlay-open');
        }

        function toggleSidebar() {
            if (sidebar.classList.contains('sidebar-open')) {
                closeSidebar();
            } else {
                openSidebar();
            }
        }

        toggleBtn.addEventListener('click', toggleSidebar);
        overlay.addEventListener('click', closeSidebar);

        var navLinks = sidebar.querySelectorAll('a[href]');
        navLinks.forEach(function (link) {
            link.addEventListener('click', closeSidebar);
        });

        window.addEventListener('resize', function () {
            if (window.innerWidth >= 768) {
                closeSidebar();
            }
        });
    }

    document.addEventListener('DOMContentLoaded', initAdminMobileNav);
})();
