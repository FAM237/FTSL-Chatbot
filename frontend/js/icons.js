// Lucide Icons Helper for Vanilla JS (Vite Bundled + Dynamic MutationObserver)
import { createIcons, icons } from 'lucide';

// Exposer globalement pour compatibilité avec tout script tiers ou inline
if (typeof window !== 'undefined') {
  window.lucide = {
    createIcons: (opts = {}) => {
      try {
        return createIcons({ icons, ...opts });
      } catch (err) {
        console.warn('[Icons] createIcons error:', err);
      }
    },
    icons
  };
}

let refreshTimeout = null;

export function refreshIcons() {
  if (typeof window === 'undefined') return;

  try {
    if (typeof createIcons === 'function' && icons) {
      createIcons({ icons });
    }
  } catch (e) {
    try {
      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
      }
    } catch (err) {
      console.warn('[Icons] Erreur lors du rafraîchissement des icônes Lucide:', err);
    }
  }
}

/**
 * Version différée pour éviter les appels multiples lors des rendus en rafale
 */
export function scheduleRefreshIcons() {
  if (refreshTimeout) {
    cancelAnimationFrame(refreshTimeout);
  }
  refreshTimeout = requestAnimationFrame(() => {
    refreshIcons();
  });
}

// Initialisation immédiate et observation continue du DOM
if (typeof window !== 'undefined') {
  const initObserver = () => {
    refreshIcons();

    // Observer les modifications du DOM pour convertir automatiquement toutes les nouvelles balises <i data-lucide="...">
    if (typeof MutationObserver !== 'undefined' && document.body) {
      const observer = new MutationObserver((mutations) => {
        let hasNewIcons = false;
        for (const mutation of mutations) {
          if (mutation.addedNodes && mutation.addedNodes.length > 0) {
            for (const node of mutation.addedNodes) {
              if (node.nodeType === 1) { // ELEMENT_NODE
                if (node.hasAttribute && (node.hasAttribute('data-lucide') || node.hasAttribute('icon-name'))) {
                  hasNewIcons = true;
                  break;
                }
                if (node.querySelector && (node.querySelector('[data-lucide]') || node.querySelector('[icon-name]'))) {
                  hasNewIcons = true;
                  break;
                }
              }
            }
          }
          if (hasNewIcons) break;
        }

        if (hasNewIcons) {
          scheduleRefreshIcons();
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true
      });
    }
  };

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initObserver);
  } else {
    initObserver();
  }

  // Filet de sécurité à 100ms et 500ms
  setTimeout(refreshIcons, 100);
  setTimeout(refreshIcons, 500);
}



