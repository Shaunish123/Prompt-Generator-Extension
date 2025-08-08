document.addEventListener('DOMContentLoaded', function() {
    // Theme initialization and management
    const toggleSwitch = document.querySelector('.theme-switch input[type="checkbox"]');
    
    // Function to set theme
    function setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        toggleSwitch.checked = theme === 'dark';
    }

    // Check for saved theme preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
        setTheme(savedTheme);
    } else {
        setTheme('dark');
    }

    // Listen for storage changes from other pages
    window.addEventListener('storage', function(e) {
        if (e.key === 'theme') {
            setTheme(e.newValue);
        }
    });

    // Theme switch handler
    toggleSwitch.addEventListener('change', function(e) {
        const theme = e.target.checked ? 'dark' : 'light';
        setTheme(theme);
    });

    const categoryList = document.querySelector('.category-list');
    const promptList = document.getElementById('promptList');
    const promptForm = document.getElementById('promptForm');
    const templateForm = document.getElementById('templateForm');
    const finalPrompt = document.getElementById('finalPrompt');
    const placeholderInputs = document.getElementById('placeholderInputs');
    const copyPromptButton = document.getElementById('copyPrompt');
    const createTemplateButton = document.getElementById('createTemplate');
    const saveTemplateButton = document.getElementById('saveTemplate');
    const cancelTemplateButton = document.getElementById('cancelTemplate');
    let currentTemplate = '';
    let currentPlaceholders = [];

    // Initialize with first category
    showPromptsForCategory('learning');

    // Category selection
    categoryList.addEventListener('click', function(e) {
        if (e.target.tagName === 'LI') {
            // Remove active class from all categories
            document.querySelectorAll('.category-list li').forEach(li => {
                li.classList.remove('active');
            });
            
            // Add active class to clicked category
            e.target.classList.add('active');
            
            const category = e.target.getAttribute('data-category');
            showPromptsForCategory(category);
            
            // Hide both forms when switching categories
            promptForm.style.display = 'none';
            templateForm.style.display = 'none';
        }
    });

    function showPromptsForCategory(category) {
        promptList.innerHTML = '';
        // Ensure the category exists and has templates
        if (!promptTemplates[category] || !Array.isArray(promptTemplates[category])) {
            promptTemplates[category] = [];
        }
        promptTemplates[category].forEach((prompt, index) => {
            const promptElement = document.createElement('div');
            promptElement.className = 'prompt-item';
            
            // Create prompt title container
            const titleContainer = document.createElement('div');
            titleContainer.className = 'prompt-title';
            titleContainer.textContent = prompt.title;
            titleContainer.addEventListener('click', () => showPromptForm(prompt));
            
            promptElement.appendChild(titleContainer);
            
            // Add delete button for custom prompts
            if (category === 'custom') {
                const deleteButton = document.createElement('button');
                deleteButton.className = 'delete-prompt';
                deleteButton.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24">
                    <path fill="currentColor" d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                </svg>`;
                deleteButton.title = 'Delete Template';
                deleteButton.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    try {
                        if (confirm(`Are you sure you want to delete the template "${prompt.title}"?`)) {
                            // Hide any active forms
                            promptForm.style.display = 'none';
                            templateForm.style.display = 'none';
                            
                            // Remove the template from the array
                            promptTemplates.custom = promptTemplates.custom.filter((_, i) => i !== index);
                            
                            // Save the updated templates
                            const saved = await TemplateStorage.save(promptTemplates.custom);
                            
                            if (saved) {
                                Notifications.show('Template deleted successfully', 'success');
                                showPromptsForCategory('custom');
                            } else {
                                throw new Error('Failed to save after deletion');
                            }
                        }
                    } catch (error) {
                        console.error('Error deleting template:', error);
                        Notifications.show('Failed to delete template. Please try again.', 'error');
                        // Refresh the display to ensure consistency
                        showPromptsForCategory('custom');
                    }
                });
                promptElement.appendChild(deleteButton);
            }
            
            promptList.appendChild(promptElement);
        });
    }

    function showPromptForm(prompt) {
        currentTemplate = prompt.template;
        currentPlaceholders = prompt.placeholders;
        
        // Show the form
        promptForm.style.display = 'block';
        
        // Set initial template text
        finalPrompt.value = prompt.template;
        
        // Adjust textarea height to content
        finalPrompt.style.height = 'auto';
        finalPrompt.style.height = Math.min(500, Math.max(200, finalPrompt.scrollHeight)) + 'px';
        
        // Create placeholder inputs first
        placeholderInputs.innerHTML = '';
        prompt.placeholders.forEach(placeholder => {
            const div = document.createElement('div');
            div.className = 'placeholder-input';
            
            const label = document.createElement('label');
            label.textContent = placeholder.replace('_', ' ').toUpperCase();
            
            const input = document.createElement('input');
            input.type = 'text';
            input.placeholder = `Enter ${placeholder.replace('_', ' ')}`;
            input.addEventListener('input', updateFinalPrompt);
            
            div.appendChild(label);
            div.appendChild(input);
            placeholderInputs.appendChild(div);
        });

        // Scroll to the input fields with smooth animation
        setTimeout(() => {
            placeholderInputs.scrollIntoView({ 
                behavior: 'smooth', 
                block: 'center'
            });
        }, 100);
        
        // Auto-adjust textarea height
        finalPrompt.addEventListener('input', () => {
            finalPrompt.style.height = 'auto';
            finalPrompt.style.height = Math.min(500, Math.max(200, finalPrompt.scrollHeight)) + 'px';
        });
        // Initialize final prompt
        updateFinalPrompt();
    }

    function updateFinalPrompt() {
        let updatedPrompt = currentTemplate;
        const inputs = placeholderInputs.querySelectorAll('input');
        
        currentPlaceholders.forEach((placeholder, index) => {
            const value = inputs[index].value.trim() || `[${placeholder}]`;
            // Escape special characters in the placeholder and create a more flexible regex
            const escapedPlaceholder = placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp('\\[' + escapedPlaceholder + '\\]', 'g');
            updatedPrompt = updatedPrompt.replace(regex, value);
        });
        
        finalPrompt.value = updatedPrompt;
    }

    // Copy prompt button functionality
    copyPromptButton.addEventListener('click', function() {
        finalPrompt.select();
        document.execCommand('copy');
        
        // Visual feedback
        const originalText = this.textContent;
        this.textContent = 'Copied!';
        setTimeout(() => {
            this.textContent = originalText;
        }, 1500);
    });

    // Create Template button handler
    createTemplateButton.addEventListener('click', function() {
        promptForm.style.display = 'none';
        templateForm.style.display = 'block';
        promptList.innerHTML = '';
    });

    // Save Template button handler
    saveTemplateButton.addEventListener('click', async function() {
        const title = document.getElementById('templateTitle').value.trim();
        const template = document.getElementById('templateText').value.trim();
        const placeholders = document.getElementById('placeholderList').value
            .split(',')
            .map(p => p.trim())
            .filter(p => p.length > 0);

        // Check current storage usage
        const currentUsage = checkStorageCapacity();

        if (!title || !template) {
            alert('Please fill in all required fields');
            return;
        }

        // Check if we're approaching storage limit
        if (currentUsage > STORAGE.WARNING_THRESHOLD_MB) {
            if (currentUsage >= STORAGE.LIMIT_MB) {
                alert('Storage limit reached! Please delete some templates before adding new ones.');
                return;
            }
            if (!confirm('Warning: Storage is almost full. Continue saving?')) {
                return;
            }
        }

        const newTemplate = {
            title: title,
            template: template,
            placeholders: placeholders
        };

        try {
            // Validate placeholders are actually used in the template
            const unusedPlaceholders = placeholders.filter(p => !template.includes(`[${p}]`));
            if (unusedPlaceholders.length > 0) {
                alert(`Warning: The following placeholders are not used in your template: ${unusedPlaceholders.join(', ')}`);
                return;
            }

            // Add to custom templates
            promptTemplates.custom = promptTemplates.custom || [];
            promptTemplates.custom.push(newTemplate);
            
            // Save using the TemplateStorage manager
            const saved = await TemplateStorage.save(promptTemplates.custom);
            if (saved) {
                // Clear form
                document.getElementById('templateTitle').value = '';
                document.getElementById('templateText').value = '';
                document.getElementById('placeholderList').value = '';

                // Hide form
                templateForm.style.display = 'none';

                // Show success notification
                Notifications.show('Template saved successfully!', 'success');

                // If we're in the custom category, refresh the display
                const activeCategory = document.querySelector('.category-list li.active');
                if (activeCategory && activeCategory.getAttribute('data-category') === 'custom') {
                    showPromptsForCategory('custom');
                }
            }
        } catch (error) {
            console.error('Error saving template:', error);
            Notifications.show('Failed to save template. Please try again.', 'error');
        }
    });

    // Cancel Template button handler
    cancelTemplateButton.addEventListener('click', function() {
        templateForm.style.display = 'none';
        document.getElementById('templateTitle').value = '';
        document.getElementById('templateText').value = '';
        document.getElementById('placeholderList').value = '';
        
        // Show prompts for current category
        const activeCategory = document.querySelector('.category-list li.active');
        if (activeCategory) {
            showPromptsForCategory(activeCategory.getAttribute('data-category'));
        }
    });
});
