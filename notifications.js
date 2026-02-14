// ==========================================================
// notifications.js : Système de Notifications Global
// ==========================================================

// Définition du chemin du fichier audio
// NOTE: Vous devez placer un fichier audio de notification (ex: 'notify.mp3') dans votre dossier.
const NOTIFICATION_SOUND_PATH = 'notify.mp3';

/**
 * Affiche une notification toast personnalisée.
 * @param {string} message - Le message à afficher.
 * @param {string} type - Le type de notification ('success', 'error', 'info').
 */
function showNotification(message, type = 'info') {
    const container = document.getElementById('notification-container');
    if (!container) {
        console.error('Le conteneur de notification (#notification-container) est manquant dans le HTML.');
        alert(`[${type.toUpperCase()}] : ${message}`);
        return;
    }

    const notification = document.createElement('div');
    notification.className = `notification notification-${type} hide-init`;

    let icon = '';
    if (type === 'success') {
        icon = '<i class="fas fa-check-circle"></i>';
    } else if (type === 'error') {
        icon = '<i class="fas fa-exclamation-triangle"></i>';
    } else {
        icon = '<i class="fas fa-info-circle"></i>';
    }

    notification.innerHTML = `${icon} <span>${message}</span>`;

    // Jouer le son
    const sound = document.getElementById('notification-sound');
    if (sound) {
        sound.currentTime= 0
        sound.play().catch(e => console.log("Erreur de lecture audio : ", e));
    }

    // Fin du son
    container.appendChild(notification);

    setTimeout(() => {
        notification.classList.remove('hide-init');
        notification.classList.add('show');
        container.offsetHeight;
    }, 10);

    setTimeout(() => {
        notification.classList.remove('show');
        notification.classList.add('hide');

        const animationDuration = parseFloat(getComputedStyle(notification).animationDuration) * 1000;

        const finalDelay = Math.max(animationDuration || 500, 500);

        setTimeout(() => {
            container.removeChild(notification);
        }, finalDelay);

    }, 5000);
}