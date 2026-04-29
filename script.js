/**
 * FileCompact - Core Logic
 * Developed by Chaniru Weerasinghe
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const compressBtn = document.getElementById('compressBtn');
    const fileListContainer = document.getElementById('fileList');
    const compressionLevelSelect = document.getElementById('compressionLevel');
    const progressContainer = document.getElementById('progressContainer');
    const progressBarFill = document.getElementById('progressBarFill');
    const progressPercent = document.getElementById('progressPercent');
    const toastContainer = document.getElementById('toastContainer');

    let selectedFiles = [];
    let currentCompressionLevel = 5;

    // --- Custom Select Logic ---
    const selectTrigger = compressionLevelSelect.querySelector('.select-trigger');
    const selectOptions = compressionLevelSelect.querySelector('.select-options');
    const options = compressionLevelSelect.querySelectorAll('.option');

    selectTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        compressionLevelSelect.classList.toggle('active');
    });

    options.forEach(option => {
        option.addEventListener('click', () => {
            options.forEach(opt => opt.classList.remove('selected'));
            option.classList.add('selected');
            currentCompressionLevel = parseInt(option.dataset.value);
            selectTrigger.querySelector('span').textContent = option.textContent;
            compressionLevelSelect.classList.remove('active');
            showToast(`Compression level set to ${option.textContent}`, 'info');
        });
    });

    document.addEventListener('click', () => {
        compressionLevelSelect.classList.remove('active');
    });

    // --- File Handling ---
    dropZone.addEventListener('click', () => fileInput.click());

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('drag-over');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        handleFiles(e.dataTransfer.files);
    });

    fileInput.addEventListener('change', (e) => {
        handleFiles(e.target.files);
    });

    function handleFiles(files) {
        try {
            const filesArray = Array.from(files);
            
            if (filesArray.length === 0) return;

            filesArray.forEach(file => {
                // Validation: Check for duplicates
                if (selectedFiles.some(f => f.name === file.name && f.size === file.size)) {
                    showToast(`File "${file.name}" is already added.`, 'error');
                    return;
                }

                // Exception Handling: Max size (e.g., 200MB for browser safety)
                if (file.size > 200 * 1024 * 1024) {
                    showToast(`File "${file.name}" exceeds 200MB limit.`, 'error');
                    return;
                }

                selectedFiles.push(file);
                addFileToList(file);
            });

            updateButtonState();
            if (filesArray.length > 0) {
                showToast(`Added ${filesArray.length} file(s) successfully.`, 'success');
            }
        } catch (error) {
            console.error('File handling error:', error);
            showToast('Failed to process files. Please try again.', 'error');
        }
    }

    function addFileToList(file) {
        const item = document.createElement('div');
        item.className = 'file-item';
        item.innerHTML = `
            <i data-lucide="file" class="file-icon"></i>
            <div class="file-info">
                <span class="file-name">${file.name}</span>
                <span class="file-size">${formatBytes(file.size)}</span>
            </div>
            <button class="remove-btn" aria-label="Remove file">
                <i data-lucide="x"></i>
            </button>
        `;

        const removeBtn = item.querySelector('.remove-btn');
        removeBtn.addEventListener('click', () => {
            selectedFiles = selectedFiles.filter(f => f !== file);
            item.style.opacity = '0';
            item.style.transform = 'translateX(20px)';
            setTimeout(() => {
                item.remove();
                updateButtonState();
            }, 300);
        });

        fileListContainer.appendChild(item);
        lucide.createIcons();
    }

    function updateButtonState() {
        compressBtn.disabled = selectedFiles.length === 0;
    }

    function formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }

    // --- Compression Logic ---
    compressBtn.addEventListener('click', async () => {
        if (selectedFiles.length === 0) return;

        try {
            compressBtn.disabled = true;
            progressContainer.style.display = 'block';
            progressBarFill.style.width = '0%';
            progressPercent.textContent = '0%';

            const zip = new JSZip();
            
            // Add files to zip
            selectedFiles.forEach(file => {
                zip.file(file.name, file);
            });

            // Generate zip
            const content = await zip.generateAsync({
                type: 'blob',
                compression: 'DEFLATE',
                compressionOptions: {
                    level: currentCompressionLevel
                }
            }, (metadata) => {
                const percent = Math.floor(metadata.percent);
                progressBarFill.style.width = `${percent}%`;
                progressPercent.textContent = `${percent}%`;
            });

            // Trigger download
            const url = URL.createObjectURL(content);
            const a = document.createElement('a');
            a.href = url;
            a.download = `FileCompact_${new Date().getTime()}.zip`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            showToast('Files compressed successfully!', 'success');
            
            // Cleanup
            setTimeout(() => {
                progressContainer.style.display = 'none';
                compressBtn.disabled = false;
            }, 2000);

        } catch (error) {
            console.error('Compression error:', error);
            showToast('Compression failed. Please try again.', 'error');
            compressBtn.disabled = false;
            progressContainer.style.display = 'none';
        }
    });

    // --- Toast Notification System ---
    function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = 'info';
        if (type === 'success') icon = 'check-circle';
        if (type === 'error') icon = 'alert-circle';

        toast.innerHTML = `
            <i data-lucide="${icon}"></i>
            <span>${message}</span>
        `;

        toastContainer.appendChild(toast);
        lucide.createIcons();

        // Auto remove
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
});
