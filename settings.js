// --- Éléments du DOM ---
const menuSettingsBtn = document.getElementById('menu-settings-btn');
const settingsDropdown = document.getElementById('settings-dropdown-content');
const settingsModal = document.getElementById('settings-modal');
let selectedStyle = 'horizontal';

function detectCurrentStyle() {
    const currentHTML = localStorage.getItem('replykit_footer') || "";
    return currentHTML.includes('<table') ? 'horizontal' : 'vertical';
}

// --- Configuration des champs de la signature ---
const DEFAULT_ROWS = [
    { value: 'John Doe', bold: true, italic: false, isLink: false, isSpace: false },
    { value: 'Commerciale', bold: false, italic: true, isLink: false, isSpace: false },
    { value: 'ReplyKit', bold: true, italic: false, isLink: false, isSpace: true },
    { value: '+33 (0)6 00 00 00 00', bold: false, italic: false, isLink: false, isSpace: false },
    { value: 'john.doe@exemple.com', bold: false, italic: false, isLink: true, isSpace: false }
];

function renderSignatureForm() {
    const container = document.getElementById('signature-fields-container');
    console.log("chargé")
    let url = `<input type="text" id="url" placeholder="URL Image Rectangulaire" value="${window.RE_IMAGE_URL}" style="width:100%;">`
    if (selectedStyle==='horizontal') {
        url = `<input type="text" id="url" placeholder="URL Image Carrée" value="${window.SQ_IMAGE_URL}" style="width:100%; margin-bottom:5px;">`
    }
    container.innerHTML = `
        <div class="image-settings" style="margin-bottom: 20px; padding: 10px; background: #f8f9fa; border-radius: 8px;">
            <label style="display:block; font-size:0.8em; margin-bottom:5px;">URL du Logos :</label>
            ${url}        
        </div>
        <div id="dynamic-rows-container"></div>
        <button id="add-row-btn" class="action-btn default-btn" style="width:100%; margin-top:10px;">
            <i class="fas fa-plus"></i> Ajouter une ligne / un espace
        </button>
    `;

    if (selectedStyle === 'horizontal') {
        document.getElementById('url').addEventListener('input', (e) => { window.SQ_IMAGE_URL = e.target.value; updateSignaturePreview(); });
    } else {
        document.getElementById('url').addEventListener('input', (e) => { window.RE_IMAGE_URL = e.target.value;console.log("test"); updateSignaturePreview(); });
    }

    document.getElementById('add-row-btn').addEventListener('click', () => addSignatureRow());

    const savedRows = JSON.parse(localStorage.getItem('replykit_signature_rows')) || DEFAULT_ROWS;
    savedRows.forEach(row => addSignatureRow(row));
}

/**
 * Ajoute une ligne de contrôle dans le formulaire
 */
function addSignatureRow(data = { label: '', value: '', bold: false, italic: false, isLink: false, isSpace: false }) {
    const container = document.getElementById('dynamic-rows-container');
    const div = document.createElement('div');
    div.className = 'field-row-complex';
    div.innerHTML = `
        <input type="checkbox" class="row-check" checked>
        <input type="text" class="row-value" placeholder="Texte" value="${data.value}">
        <div class="row-options">
            <button class="opt-btn ${data.bold ? 'active' : ''}" data-type="bold" title="Gras">B</button>
            <button class="opt-btn ${data.italic ? 'active' : ''}" data-type="italic" title="Italique">I</button>
            <button class="opt-btn ${data.isLink ? 'active' : ''}" data-type="isLink" title="Lien (Email/Web)"><i class="fas fa-link"></i></button>
            <button class="opt-btn ${data.isSpace ? 'active' : ''}" data-type="isSpace" title="Espace après">↕</button>
            <button class="opt-btn delete-row" title="Supprimer"><i class="fas fa-times"></i></button>
        </div>
    `;

    container.appendChild(div);

    div.querySelectorAll('input, button').forEach(el => {
        el.addEventListener('click', (e) => {
            if (el.classList.contains('opt-btn')) el.classList.toggle('active');
            if (el.classList.contains('delete-row')) div.remove();
            updateSignaturePreview();
        });
        el.addEventListener('input', updateSignaturePreview);
    });
}

/**
 * Génère le code HTML final de la signature
 */
function generateSignatureHTML() {
    let infoRowsHTML = "";
    const rows = document.querySelectorAll('.field-row-complex');

    rows.forEach(row => {
        const isChecked = row.querySelector('.row-check').checked;
        const value = row.querySelector('.row-value').value.trim();
        if (!isChecked || (!value && !row.querySelector('[data-type="isSpace"]').classList.contains('active'))) return;

        const isBold = row.querySelector('[data-type="bold"]').classList.contains('active');
        const isItalic = row.querySelector('[data-type="italic"]').classList.contains('active');
        const isLink = row.querySelector('[data-type="isLink"]').classList.contains('active');
        const isSpace = row.querySelector('[data-type="isSpace"]').classList.contains('active');

        let text = value;
        if (isBold) text = `<strong>${text}</strong>`;
        if (isItalic) text = `<em>${text}</em>`;
        if (isLink) {
            const href = value.includes('@') ? `mailto:${value}` : (value.startsWith('http') ? value : `https://${value}`);
            text = `<a href="${href}" style="color: #007bff; text-decoration: none;">${text}</a>`;
        }
        if (isSpace) text = text + `<br>`
        infoRowsHTML += text+'\n';
    });

    const infoBlock = `<div style="font-family: Arial, sans-serif; font-size: 11pt; color: #333; line-height: 1.4; text-align: left; white-space: pre-wrap;">${infoRowsHTML}</div>`;

    const sqImg = window.SQ_IMAGE_URL;
    const reImg = window.RE_IMAGE_URL;

    if (selectedStyle === 'horizontal') {
        return `
            <table cellpadding="0" cellspacing="0" style="font-family: Arial, sans-serif;"><tr><td style="padding-right: 20px; vertical-align: middle;"><img src="${sqImg}" alt="Logo" style="width: 200px; height: 200px; display: block;"></td>
                    <td style="border-left: 2px solid #D9D9D9; padding-left: 20px; vertical-align: middle;">${infoBlock}</td></tr></table>`;
    } else {
        return `
            <div style="font-family: Arial, sans-serif;">${infoBlock}<img src="${reImg}" alt="Logo" style="max-width: 540px; height: auto; display: block; margin-top: 15px;"></div>`;
    }
}

function updateSignaturePreview() {
    const preview = document.getElementById('live-signature-preview');
    if (preview) preview.innerHTML = generateSignatureHTML();
}

function openSettings() {
    const currentStyle = detectCurrentStyle();
    selectedStyle = currentStyle;

    document.querySelectorAll('.design-option').forEach(opt => {
        opt.classList.remove('active', 'is-current');
        if (opt.dataset.style === currentStyle) {
            opt.classList.add('active', 'is-current');
        }
    });

    goToStep(1);

    settingsModal.classList.remove('hidden-modal');
    settingsModal.style.display = 'flex';
    updateSignaturePreview();
}

function goToStep(step) {
    const s1 = document.getElementById('step-1-design');
    const s2 = document.getElementById('step-2-fields');
    const saveBtn = document.getElementById('save-settings-btn');

    if (step === 1) {
        s1.classList.remove('hidden');
        s2.classList.add('hidden');
        saveBtn.classList.add('hidden');
    } else {
        s1.classList.add('hidden');
        s2.classList.remove('hidden');
        saveBtn.classList.remove('hidden');
    }
}

function saveSettings() {
    const finalHTML = generateSignatureHTML();

    window.currentEmailFooter = finalHTML;
    localStorage.setItem('replykit_footer', finalHTML);

    closeSettingsModal();
    showNotification("Signature mise à jour !", "success");
}

function closeSettingsModal() {
    settingsModal.classList.add('hidden-modal');
    setTimeout(() => { settingsModal.style.display = 'none'; }, 300);
}

// --- Export / Import / Reset ---

function exportFullProfile() {
    const profile = {
        type: "REPLYKIT_FULL_PROFILE",
        version: "1.0",
        snippets: typeof getSnippets === "function" ? getSnippets() : [],
        footer: localStorage.getItem('replykit_footer') || ""
    };

    const dataStr = JSON.stringify(profile, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const fileName = `ReplyKit_Profile_${new Date().toISOString().slice(0,10)}.json`;

    const link = document.createElement('a');
    link.setAttribute('href', dataUri);
    link.setAttribute('download', fileName);
    link.click();
}

// --- Écouteurs d'Événements ---

menuSettingsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    settingsDropdown.classList.toggle('hidden');
});

document.addEventListener('click', () => settingsDropdown.classList.add('hidden'));

document.getElementById('opt-edit-signature').addEventListener('click', (e) => {
    e.preventDefault();
    openSettings();
});

document.querySelectorAll('.design-option').forEach(opt => {
    opt.addEventListener('click', () => {
        document.querySelectorAll('.design-option').forEach(o => o.classList.remove('active'));
        opt.classList.add('active');
        selectedStyle = opt.dataset.style;
        updateSignaturePreview();
        renderSignatureForm()
        goToStep(2);
    });
});

document.getElementById('back-to-step-1').addEventListener('click', () => goToStep(1));

document.getElementById('cancel-settings-btn').addEventListener('click', closeSettingsModal);
document.getElementById('save-settings-btn').addEventListener('click', saveSettings);
document.getElementById('opt-export-profile').addEventListener('click', exportFullProfile);

document.getElementById('opt-import-profile').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('import-file-input').click();
});

document.getElementById('opt-delete-profile').addEventListener('click', (e) => {
    e.preventDefault();
    askConfirmation(
        "Réinitialisation Totale",
        "Vous allez perdre tous vos snippets et votre signature. Continuer ?",
        () => {
            localStorage.clear();
            location.reload();
        },
        'danger-btn'
    );
});

renderSignatureForm()