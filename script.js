window.SQ_IMAGE_URL = localStorage.getItem('replykit_sq_img') ||"https://guerard.robcorp.net/img/replykit_footer_square.png";
window.RE_IMAGE_URL = localStorage.getItem('replykit_re_img') ||"https://guerard.robcorp.net/img/replykit_footer_rect.png";
const EMAIL_PERSONNEL = "john.doe@exemple.com";

const DEFAULT_FOOTER = `
---
<span style="font-weight: bold;">John Doe</span>
Commerciale
Com
<span style="font-weight: bold;">ReplyKit</span>
M +33 (0)6 00 00 00 00
E <a href="mailto:${EMAIL_PERSONNEL}" style="color: #007bff; text-decoration: none;">${EMAIL_PERSONNEL}</a>

<span style="font-weight: bold;">ReplyKit SARL</span>
1 rue de la chapelle
10000 Troyes
France
<img src="${RE_IMAGE_URL}" alt="Logo Reply Kit" style="width: 542px; height: auto; display: block;">
`;

window.currentEmailFooter = localStorage.getItem('replykit_footer') || DEFAULT_FOOTER;

let currentSnippetId = null;

function getSnippets() {
    const stored = localStorage.getItem('snippets');
    return stored ? JSON.parse(stored) : [];
}

/**
 * Ouvre la modale de confirmation personnalisée
 * @param {string} title - Titre de la modale
 * @param {string} message - Message de corps
 * @param {function} onConfirm - Fonction à appeler en cas de validation
 * @param {string} btnClass - Classe CSS pour le bouton (danger-btn ou primary-btn)
 */
function askConfirmation(title, message, onConfirm, btnClass = 'danger-btn') {
    const modal = document.getElementById('confirm-modal');
    const titleEl = document.getElementById('confirm-modal-title');
    const messageEl = document.getElementById('confirm-modal-message');
    const executeBtn = document.getElementById('confirm-execute-btn');
    const cancelBtn = document.getElementById('confirm-cancel-btn');

    // Mise à jour du contenu
    titleEl.textContent = title;
    messageEl.textContent = message;

    // Mise à jour du style du bouton de validation
    executeBtn.className = `action-btn ${btnClass}`;
    executeBtn.textContent = (btnClass === 'danger-btn') ? "Supprimer / Écraser" : "Confirmer l'import";

    modal.classList.remove('hidden-modal');
    modal.style.display = 'flex';

    // Nettoyage des anciens écouteurs pour éviter les exécutions multiples
    const newExecuteBtn = executeBtn.cloneNode(true);
    executeBtn.parentNode.replaceChild(newExecuteBtn, executeBtn);

    const close = () => {
        modal.classList.add('hidden-modal');
        setTimeout(() => { modal.style.display = 'none'; }, 300);
    };

    // Nouveaux écouteurs
    newExecuteBtn.addEventListener('click', () => {
        onConfirm();
        close();
    });

    cancelBtn.onclick = close;
}

document.addEventListener('DOMContentLoaded', () => {
    // --- Éléments du DOM ---
    const snippetForm = document.getElementById('snippet-form');
    const snippetList = document.getElementById('snippet-list');
    const newSnippetBtn = document.getElementById('new-snippet-btn');
    const snippetTypeSelect = document.getElementById('snippet-type');
    const emailFieldsDiv = document.getElementById('email-fields');
    const copyActionBtn = document.getElementById('copy-action-btn');
    const emailActionBtn = document.getElementById('email-action-btn');
    const exportBtn = document.getElementById('export-all-btn');
    const importBtn = document.getElementById('import-btn');
    const importFileInput = document.getElementById('import-file-input');
    const shareSnippetBtn = document.getElementById('share-snippet-btn');

    // Éléments UI/Contrôle
    const mainArea = document.getElementById('main-area');
    const welcomeMessage = document.getElementById('welcome-message');
    const searchInput = document.getElementById('search-input');
    const viewArea = document.getElementById('view-area');
    const editorArea = document.getElementById('editor-area');
    const editSnippetBtn = document.getElementById('edit-snippet-btn');
    const deleteSnippetBtnView = document.getElementById('delete-snippet-btn-view');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    const viewTitle = document.getElementById('view-title');
    const emailViewDetails = document.getElementById('email-view-details');
    const viewTo = document.getElementById('view-to');
    const viewCc = document.getElementById('view-cc');
    const viewSubject = document.getElementById('view-subject');
    const viewPreview = document.getElementById('view-preview');
    const editorTitle = document.getElementById('editor-title');

    // --- Fonctions Utilitaires de LocalStorage (Inchangées) ---

    function saveSnippets(snippets) {
        localStorage.setItem('snippets', JSON.stringify(snippets));
    }

    /**
     * Nettoie une chaîne de destinataires pour n'afficher que les noms.
     * @param {string} recipientsString - La chaîne de destinataires.
     * @returns {string} Les noms des destinataires séparés par des virgules.
     */
    function cleanRecipients(recipientsString) {
        if (!recipientsString) return 'N/A';

        const recipientsList = recipientsString.split(',');

        const names = recipientsList.map(recipient => {
            const trimmedRecipient = recipient.trim();

            const bracketIndex = trimmedRecipient.indexOf('<');
            if (bracketIndex !== -1) {
                return trimmedRecipient.substring(0, bracketIndex).trim();
            } else {
                return trimmedRecipient;
            }
        }).filter(name => name);

        return names.join(', ');
    }

    // --- Logique du Traitement du Contenu : Dates et Variables (Inchangées) ---

    function formatDate(date, format) {
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const yearFull = String(date.getFullYear());
        const yearShort = yearFull.slice(-2);

        let formatted = format;

        formatted = formatted.replace('jj', day);
        formatted = formatted.replace('mm', month);
        formatted = formatted.replace('aaaa', yearFull);
        formatted = formatted.replace('aa', yearShort);

        return formatted;
    }

    function processDateShortcuts(text) {
        if (!text) return '';

        text = text.replace(/\[date\s+(.*?)\]/g, (match, format) => {
            const today = new Date();
            return formatDate(today, format.trim());
        });

        text = text.replace(/\[date\+(\d+)(j|m|a)\s+(.*?)\]/g, (match, value, unit, format) => {
            const num = parseInt(value, 10);
            let newDate = new Date();

            if (unit === 'j') {
                newDate.setDate(newDate.getDate() + num);
            } else if (unit === 'm') {
                newDate.setMonth(newDate.getMonth() + num);
            } else if (unit === 'a') {
                newDate.setFullYear(newDate.getFullYear() + num);
            }

            return formatDate(newDate, format.trim());
        });

        return text;
    }

    function processVariables(text) {
        if (!text) return '';

        const variables = text.match(/\[\[(.*?)\]\]/g) || [];

        variables.forEach(placeholder => {
            const varName = placeholder.substring(2, placeholder.length - 2).trim();
            const value = prompt(`Veuillez entrer la valeur pour : "${varName}"`);

            if (value !== null) {
                const regex = new RegExp(placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
                text = text.replace(regex, value);
            } else {
                const regex = new RegExp(placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
                text = text.replace(regex, '');
            }
        });

        return text;
    }

    function processSnippetContent(text) {
        let processedText = processDateShortcuts(text);
        processedText = processVariables(processedText);
        return processedText;
    }

    // --- Gestion de l'UI et Affichage (Inchangées) ---

    function toggleEmailFields() {
        if (snippetTypeSelect.value === 'email') {
            emailFieldsDiv.classList.remove('hidden-fields');
        } else {
            emailFieldsDiv.classList.add('hidden-fields');
        }
    }

    function toggleViewMode(mode) {
        if (mode === 'edit') {
            viewArea.classList.add('hidden');
            editorArea.classList.remove('hidden');
        } else {
            viewArea.classList.remove('hidden');
            editorArea.classList.add('hidden');
        }
    }

    function renderSnippetList(dataToRender = getSnippets()) {
        snippetList.innerHTML = '';

        dataToRender.forEach(snippet => {
            const li = document.createElement('li');
            li.textContent = snippet.name;
            li.dataset.id = snippet.id;
            li.classList.toggle('active', snippet.id === currentSnippetId);

            li.addEventListener('click', () => {
                loadSnippetForEditing(snippet.id);
                loadSnippetForAction(snippet.id);
            });

            snippetList.appendChild(li);
        });
    }

    function filterSnippets() {
        const searchTerm = searchInput.value.toLowerCase();
        const snippets = getSnippets();

        const filteredSnippets = snippets.filter(snippet =>
            snippet.name.toLowerCase().includes(searchTerm)
        );

        renderSnippetList(filteredSnippets);
    }

    function resetForm() {
        snippetForm.reset();
        currentSnippetId = null;

        mainArea.classList.add('hidden');
        welcomeMessage.style.display = 'block';

        editorTitle.textContent = 'Créer un Nouveau Snippet';
        deleteSnippetBtnView.classList.add('hidden');
        emailFieldsDiv.classList.add('hidden-fields');

        renderSnippetList();
    }

    function triggerDelete() {
        if (!currentSnippetId) return;
        const snippets = getSnippets();
        const snippet = snippets.find(s => s.id === currentSnippetId);
        if (snippet) {
            askConfirmation(
                "Supprimer le snippet",
                "Voulez-vous vraiment supprimer le snippet " + snippet.name + "? Cette action est irréversible.",
                deleteSnippet,
                'danger-btn'
            );
        }
    }

    // --- Chargement et Sauvegarde (Inchangées) ---

    function loadSnippetForEditing(id) {
        const snippets = getSnippets();
        const snippet = snippets.find(s => s.id === id);
        if (!snippet) return;

        currentSnippetId = id;

        mainArea.classList.remove('hidden');
        welcomeMessage.style.display = 'none';

        viewTitle.textContent = snippet.name;
        viewTo.textContent = cleanRecipients(snippet.to) || 'N/A';
        viewCc.textContent = cleanRecipients(snippet.cc) || 'N/A';
        viewSubject.textContent = processDateShortcuts(snippet.subject) || 'N/A';

        emailViewDetails.style.display = (snippet.type === 'email') ? 'block' : 'none';

        toggleViewMode('view');

        document.getElementById('snippet-name').value = snippet.name;
        snippetTypeSelect.value = snippet.type || 'text';
        document.getElementById('snippet-body').value = snippet.body;
        document.getElementById('email-subject').value = snippet.subject || '';
        document.getElementById('email-to').value = snippet.to || '';
        document.getElementById('email-cc').value = snippet.cc || '';

        editorTitle.textContent = 'Éditer le Snippet : ' + snippet.name;
        deleteSnippetBtnView.classList.remove('hidden');

        toggleEmailFields();
        renderSnippetList();
    }

    function saveSnippet(e) {
        e.preventDefault();

        const snippets = getSnippets();
        const isEmail = snippetTypeSelect.value === 'email';

        const newSnippet = {
            id: currentSnippetId || Date.now().toString(),
            name: document.getElementById('snippet-name').value,
            type: snippetTypeSelect.value,
            body: document.getElementById('snippet-body').value,
            subject: isEmail ? document.getElementById('email-subject').value : '',
            to: isEmail ? document.getElementById('email-to').value : '',
            cc: isEmail ? document.getElementById('email-cc').value : ''
        };

        if (currentSnippetId) {
            const index = snippets.findIndex(s => s.id === currentSnippetId);
            if (index !== -1) {
                snippets[index] = newSnippet;
            }
        } else {
            snippets.push(newSnippet);
        }

        saveSnippets(snippets);
        showNotification(`Snippet "${newSnippet.name}" sauvegardé !`, 'success');

        loadSnippetForEditing(newSnippet.id);
        loadSnippetForAction(newSnippet.id);
    }

    function deleteSnippet() {
        if (!currentSnippetId) return;

        let snippets = getSnippets();
        snippets = snippets.filter(s => s.id !== currentSnippetId);
        saveSnippets(snippets);

        showNotification("Snippet supprimé.", 'success');
        resetForm();
    }

    // --- Gestion des Actions (Copie et Mailto) ---

    let currentProcessedContent = null;
    let currentActionSnippet = null;

    /**
     * Charge un snippet pour l'exécution rapide et génère le contenu traité.
     */
    function loadSnippetForAction(id) {
        const snippets = getSnippets();
        const snippet = snippets.find(s => s.id === id);
        if (!snippet) return;

        currentActionSnippet = snippet;

        const processedSnippetBody = processSnippetContent(snippet.body);

        let contentToCopy;

        if (snippet.type === 'email') {

            const snippetBodyHTML = processedSnippetBody.replace(/\n/g, '<br>');
            viewPreview.innerHTML = processedSnippetBody + currentEmailFooter;

            contentToCopy = processedSnippetBody;

            copyActionBtn.style.display = 'none';
            emailActionBtn.style.display = 'inline-block';
        } else {
            contentToCopy = processedSnippetBody;
            viewPreview.textContent = contentToCopy;

            copyActionBtn.style.display = 'inline-block';
            emailActionBtn.style.display = 'none';
        }

        currentProcessedContent = contentToCopy;

        viewPreview.classList.remove('placeholder-text');
    }

    /**
     * Copie le contenu traité dans le presse-papiers (texte brut uniquement).
     */
    function copyContent() {
        if (!currentProcessedContent) return Promise.reject(new Error("Pas de contenu à copier."));

        return navigator.clipboard.writeText(currentProcessedContent)
            .then(() => {
                showNotification('Contenu copié dans le presse-papiers !', 'success');
            })
            .catch(err => {
                console.error('Erreur de copie : ', err);
                showNotification("Erreur lors de la copie. Le navigateur peut exiger un contexte sécurisé (HTTPS).", 'error');
                return Promise.reject(err);
            });
    }

    /**
     * Ouvre un nouveau mail pré-rempli (via mailto). Déclenche la copie en un clic.
     */
    function openInGmail() {
        if (!currentActionSnippet) return;

        const snippet = currentActionSnippet;

        copyContent()
            .then(() => {

                const finalSubject = processDateShortcuts(snippet.subject);

                const recipientsTo = snippet.to.split(',').map(e => e.trim()).filter(e => e).join(',');
                const recipientsCc = snippet.cc.split(',').map(e => e.trim()).filter(e => e).join(',');

                const encodedSubject = encodeURIComponent(finalSubject);
                const encodedTo = encodeURIComponent(recipientsTo);
                const encodedCc = encodeURIComponent(recipientsCc);

                let gmailLink = `https://mail.google.com/mail/?view=cm&fs=1`;

                if (encodedTo) {
                    gmailLink += `&to=${encodedTo}`;
                }
                if (encodedCc) {
                    gmailLink += `&cc=${encodedCc}`;
                }
                if (encodedSubject) {
                    gmailLink += `&su=${encodedSubject}`;
                }

                window.open(gmailLink, '_blank');

            })
            .catch(() => {

            });
    }

    function exportAllSnippets() {
        const snippets = getSnippets();
        if (snippets.length === 0) {
            showNotification("Aucun snippet à exporter.", "error");
            return;
        }

        const dataStr = JSON.stringify(snippets, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

        const exportFileDefaultName = `ReplyKit_Snippets_${new Date().toLocaleDateString().replace(/\//g, '-')}.json`;

        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();

        showNotification("Exportation réussie !", "success");
    }

    /**
     * Gère l'importation de snippets à partir d'un fichier JSON.
     */
    function handleImport(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const data = JSON.parse(e.target.result);

                if (data.type === "REPLYKIT_FULL_PROFILE") {
                    askConfirmation(
                        "Importer un Profil Complet",
                        "Cela va écraser votre signature actuelle et vos snippets par ceux du fichier. Continuer ?",
                        () => {
                            localStorage.setItem('replykit_footer', data.footer);
                            currentEmailFooter = data.footer;
                            saveSnippets(data.snippets);
                            renderSnippetList();
                            showNotification("Profil complet restauré !", "success");
                        },
                        'primary-btn'
                    );
                }
                else if (Array.isArray(data)) {
                    const current = getSnippets();
                    saveSnippets([...current, ...data]);
                    showNotification(`${data.length} snippets ajoutés à votre liste !`, "success");
                }

                renderSnippetList();
            } catch (err) {
                showNotification("Erreur : Le fichier n'est pas au format ReplyKit.", "error");
            }
            event.target.value = '';
        };
        reader.readAsText(file);
    }

    function exportCurrentSnippet() {
        if (!currentSnippetId) return;

        const snippets = getSnippets();
        const snippet = snippets.find(s => s.id === currentSnippetId);

        if (!snippet) {
            showNotification("Erreur : Impossible de trouver le snippet.", "error");
            return;
        }

        const dataStr = JSON.stringify([snippet], null, 2);
        const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

        const fileName = `ReplyKit_${snippet.name.replace(/[^a-z0-9]/gi, '_')}.json`;

        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', fileName);
        linkElement.click();

        showNotification(`Snippet "${snippet.name}" prêt au partage !`, "success");
    }

    // --- Écouteurs d'Événements et Initialisation ---

    snippetForm.addEventListener('submit', saveSnippet);

    newSnippetBtn.addEventListener('click', () => {
        resetForm();
        mainArea.classList.remove('hidden');
        welcomeMessage.style.display = 'none';
        toggleViewMode('edit');
    });

    snippetTypeSelect.addEventListener('change', toggleEmailFields);
    deleteSnippetBtnView.addEventListener('click', triggerDelete);

    editSnippetBtn.addEventListener('click', () => {
        if (currentSnippetId) {
            toggleViewMode('edit');
        }
    });

    cancelEditBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (currentSnippetId) {
            loadSnippetForEditing(currentSnippetId);
        } else {
             resetForm();
        }
    });

    copyActionBtn.addEventListener('click', copyContent);
    emailActionBtn.addEventListener('click', openInGmail);

    searchInput.addEventListener('input', filterSnippets);

    exportBtn.addEventListener('click', exportAllSnippets);

    importBtn.addEventListener('click', () => {
        importFileInput.click();
    });

    importFileInput.addEventListener('change', handleImport);

    shareSnippetBtn.addEventListener('click', exportCurrentSnippet);

    // Initialisation
    renderSnippetList();
    resetForm();
});