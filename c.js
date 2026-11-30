// Elementos del DOM
const passwordOutput = document.getElementById('password-output');
const copyBtn = document.getElementById('copy-btn');
const regenerateBtn = document.getElementById('regenerate-btn');
const saveBtn = document.getElementById('save-btn');
const lengthSlider = document.getElementById('length-slider');
const lengthValue = document.getElementById('length-value');
const strengthBar = document.getElementById('strength-bar');
const strengthText = document.getElementById('strength-text');
const historyList = document.getElementById('history-list');
const clearHistoryBtn = document.getElementById('clear-history-btn');

const checkboxes = {
    lowercase: document.getElementById('include-lowercase'),
    uppercase: document.getElementById('include-uppercase'),
    numbers: document.getElementById('include-numbers'),
    symbols: document.getElementById('include-symbols')
};

const CHAR_SETS = {
    lowercase: 'abcdefghijklmnopqrstuvwxyz',
    uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    numbers: '0123456789',
    symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?'
};

const STORAGE_KEY = 'saved_passwords_history';

// Generación criptográficamente segura usando Web Crypto API
function getSecureRandomInt(max) {
    const array = new Uint32Array(1);
    const maxValid = Math.floor(0xFFFFFFFF / max) * max;
    let randomVal;
    do {
        window.crypto.getRandomValues(array);
        randomVal = array[0];
    } while (randomVal >= maxValid);
    return randomVal % max;
}

function generatePassword() {
    const length = parseInt(lengthSlider.value, 10);
    let availableChars = '';
    const guaranteedChars = [];

    // Construir pool de caracteres y asegurar al menos 1 de cada tipo seleccionado
    Object.keys(checkboxes).forEach(key => {
        if (checkboxes[key].checked) {
            const set = CHAR_SETS[key];
            availableChars += set;
            guaranteedChars.push(set[getSecureRandomInt(set.length)]);
        }
    });

    // Evitar desmarcar todas las casillas
    if (availableChars.length === 0) {
        checkboxes.lowercase.checked = true;
        return generatePassword();
    }

    const passwordChars = [...guaranteedChars];
    for (let i = passwordChars.length; i < length; i++) {
        passwordChars.push(availableChars[getSecureRandomInt(availableChars.length)]);
    }

    // Mezcla Fisher-Yates para eliminar patrones predecibles
    for (let i = passwordChars.length - 1; i > 0; i--) {
        const j = getSecureRandomInt(i + 1);
        [passwordChars[i], passwordChars[j]] = [passwordChars[j], passwordChars[i]];
    }

    const finalPassword = passwordChars.join('');
    passwordOutput.value = finalPassword;
    evaluateStrength(finalPassword);
}

// Evaluar fortaleza (Débil, Media, Fuerte)
function evaluateStrength(password) {
    let score = 0;
    if (password.length >= 10) score++;
    if (password.length >= 14) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (password.length < 10 || score <= 3) {
        strengthText.textContent = 'Débil';
        strengthText.style.color = 'var(--weak)';
        strengthBar.style.width = '33%';
        strengthBar.style.backgroundColor = 'var(--weak)';
    } else if (score <= 5) {
        strengthText.textContent = 'Media';
        strengthText.style.color = 'var(--medium)';
        strengthBar.style.width = '66%';
        strengthBar.style.backgroundColor = 'var(--medium)';
    } else {
        strengthText.textContent = 'Fuerte';
        strengthText.style.color = 'var(--strong)';
        strengthBar.style.width = '100%';
        strengthBar.style.backgroundColor = 'var(--strong)';
    }
}

// Copiar al portapapeles
async function copyToClipboard(text, buttonElement) {
    try {
        await navigator.clipboard.writeText(text);
        const originalText = buttonElement.textContent;
        buttonElement.textContent = '¡Copiado!';
        buttonElement.classList.add('copied');
        setTimeout(() => {
            buttonElement.textContent = originalText;
            buttonElement.classList.remove('copied');
        }, 1500);
    } catch (err) {
        console.error('Error al copiar:', err);
    }
}

// Gestión del registro en localStorage
function getHistory() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

function savePasswordToHistory() {
    const currentPassword = passwordOutput.value;
    if (!currentPassword) return;

    const history = getHistory();
    // Evitar duplicados consecutivos idénticos
    if (history.length > 0 && history[0].password === currentPassword) {
        return;
    }

    const newEntry = {
        id: Date.now(),
        password: currentPassword,
        date: new Date().toLocaleString('es-MX', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
    };

    history.unshift(newEntry);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    renderHistory();
}

function deleteHistoryItem(id) {
    const history = getHistory().filter(item => item.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    renderHistory();
}

function clearAllHistory() {
    localStorage.removeItem(STORAGE_KEY);
    renderHistory();
}

function renderHistory() {
    const history = getHistory();
    historyList.innerHTML = '';

    if (history.length === 0) {
        historyList.innerHTML = '<li class="empty-msg">No hay contraseñas guardadas aún.</li>';
        return;
    }

    history.forEach(item => {
        const li = document.createElement('li');
        li.className = 'history-item';

        const infoDiv = document.createElement('div');
        infoDiv.className = 'history-info';

        const passSpan = document.createElement('span');
        passSpan.className = 'history-pass';
        passSpan.textContent = item.password; // textContent evita inyección XSS

        const dateSpan = document.createElement('span');
        dateSpan.className = 'history-date';
        dateSpan.textContent = `Guardada: ${item.date}`;

        infoDiv.appendChild(passSpan);
        infoDiv.appendChild(dateSpan);

        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'history-actions';

        const copyItemBtn = document.createElement('button');
        copyItemBtn.textContent = 'Copiar';
        copyItemBtn.onclick = () => copyToClipboard(item.password, copyItemBtn);

        const deleteItemBtn = document.createElement('button');
        deleteItemBtn.textContent = 'Eliminar';
        deleteItemBtn.style.color = 'var(--weak)';
        deleteItemBtn.onclick = () => deleteHistoryItem(item.id);

        actionsDiv.appendChild(copyItemBtn);
        actionsDiv.appendChild(deleteItemBtn);

        li.appendChild(infoDiv);
        li.appendChild(actionsDiv);
        historyList.appendChild(li);
    });
}

// Event Listeners
lengthSlider.addEventListener('input', () => {
    lengthValue.textContent = lengthSlider.value;
    generatePassword();
});

Object.values(checkboxes).forEach(checkbox => {
    checkbox.addEventListener('change', generatePassword);
});

regenerateBtn.addEventListener('click', generatePassword);
copyBtn.addEventListener('click', () => copyToClipboard(passwordOutput.value, copyBtn));
saveBtn.addEventListener('click', savePasswordToHistory);
clearHistoryBtn.addEventListener('click', clearAllHistory);

// Inicialización al cargar la página
generatePassword();
renderHistory();