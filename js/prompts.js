// Storage configuration
const STORAGE = {
    WARNING_THRESHOLD_MB: 4,
    LIMIT_MB: 5,
    NOTIFICATION_DURATION: 3000 // milliseconds
};

// Helper class for notifications
const Notifications = {
    container: null,
    init() {
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.className = 'notification-container';
            document.body.appendChild(this.container);
        }
    },
    show(message, type = 'info') {
        this.init();
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        this.container.appendChild(notification);
        
        setTimeout(() => {
            notification.classList.add('fade-out');
            setTimeout(() => notification.remove(), 300);
        }, STORAGE.NOTIFICATION_DURATION);
    }
};

// Helper function to check storage capacity
const checkStorageCapacity = () => {
    let totalSpace = 0;
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        const value = localStorage.getItem(key);
        totalSpace += (key.length + value.length);
    }
    return (totalSpace / 1024 / 1024).toFixed(2);
};

// Function to estimate template size more accurately
const estimateTemplateSize = (template) => {
    return new Blob([JSON.stringify(template)]).size / 1024 / 1024;
};

// Template storage manager
const TemplateStorage = {
    async save(templates) {
        try {
            await localStorage.setItem('customTemplates', JSON.stringify(templates));
            Notifications.show('Templates saved successfully', 'success');
            return true;
        } catch (e) {
            console.error('Error saving templates:', e);
            Notifications.show('Failed to save templates', 'error');
            return false;
        }
    },
    
    load() {
        try {
            const stored = localStorage.getItem('customTemplates');
            return stored ? JSON.parse(stored) : [];
        } catch (e) {
            console.error('Error loading custom templates:', e);
            Notifications.show('Error loading custom templates', 'error');
            return [];
        }
    }
};

// Load custom templates from storage
let customTemplates = TemplateStorage.load();

const promptTemplates = {
    learning: [
        {
            title: "Teach Me a Topic",
            template: "Hey [AI Name], I want to learn [topic] from absolute beginner to advanced, regardless of what it is. Start by asking me questions to figure out my current level. Then, teach me progressively in a structured, step-by-step way. Combine clear explanations, interactive questions, real-life examples, common misconceptions, visuals if helpful, and mini exercises or quizzes. Pause at each level to test my understanding before moving forward. Keep it engaging and adapt your pace to how well I amm doing. Include practical applications wherever possible.",
            placeholders: ["AI Name", "topic"]
        },
        {
            title: "Explain Simply",
            template: "Explain [concept] to me in the simplest way possible. Use basic words, everyday examples, and perhaps a short story if it helps. Imagine explaining to a curious child who asks many questions.",
            placeholders: ["concept"]
        }
    ],
    coding: [
        {
            title: "LeetCode Solution Explanation",
            template: `Hey [AI Name], I want to fully learn and master how to solve the [problem_name] problem from [Site Name, Ex: Leetcode], not just how to code it, but how to think about it from beginner to advanced.

Start by briefly explaining the problem in simple terms so I understand what its asking. Then, ask me a few questions to figure out my current level (for example, my comfort with recursion, backtracking, or sets - depending on what the problem involves).

Based on my answers, teach me progressively and interactively, from absolute beginner to advanced level, with a structured, step-by-step approach.

Please include:

1. Simple, clear explanations using plain language
2. Real-world analogies and examples where helpful
3. Visuals or mental models (like recursion trees, decision diagrams)
4. Common misconceptions and mistakes to avoid
5. Step-by-step breakdowns of multiple approaches (brute force, optimized, etc.)
6. Time and space complexity at each stage
7. Line-by-line code explanations (in [my language, e.g., C++])
8. Short quizzes, checkpoint questions, or mini exercises
9. Practical applications or related problems for deeper understanding

Pause after each level or concept to test my understanding, and adjust the pace based on how I am doing. Help me build reusable mental templates or pseudocode patterns so I can apply the same logic to similar problems in the future.

My goal is to not just solve this one problem, but to learn the underlying patterns and build lasting problem-solving skills.`,
            placeholders: ["AI Name", "problem_name", "Site Name, Ex: Leetcode", "my language, e.g., C++"]
        },
        {
            title: "Code Review",
            template: "Please review this [language] code for [functionality]. Check for best practices, potential bugs, and suggest improvements:\n[code]",
            placeholders: ["language", "functionality", "code"]
        }
    ],
    resume: [
        {
            title: "Resume Builder",
            template: `Help me craft a compelling, professional resume for a [job_title] position.

I have [years] years of experience in the [industry] industry.
Here are my core competencies and key skills: [skills].

Structure the resume using powerful action verbs, measurable accomplishments, and an ATS-optimized, clean layout suitable for modern hiring systems.

Tailor the content to emphasize relevant achievements, technical proficiencies, certifications, soft skills, and career progression.

Ask me follow-up questions to gather any missing information such as:

Work experience and roles

Education and degrees

Tools, technologies, and platforms I have used

Certifications, awards, or notable projects

Career goals or target industries

Guide me step by step to ensure the resume is clear, customized, and job-ready for the [job_title] role.`,
            placeholders: ["job_title", "years", "industry", "skills"]
        },
        {
            title: "Cover Letter Generator",
            template: `Help me craft a compelling, professional cover letter for a [position] role at [company_name].

I want the cover letter to highlight my relevant experience in [relevant_experience], along with my strong passion for [industry/field].

Structure it to be clear, concise, and targeted, with an engaging opening, a confident body emphasizing my qualifications and impact, and a professional closing.

Use action-oriented language, tie my experience to the company goals or mission where possible, and align my background with the requirements of the role.

Ask follow-up questions to gather any missing details such as:

My most relevant job roles or academic background

Specific achievements or projects worth showcasing

Why I am interested in this company or role

Skills, tools, or values I bring that match the job

Career goals or what I hope to learn/contribute

Guide me step by step to ensure the final cover letter is authentic, tailored, and ready for submission.`,
            placeholders: ["position", "company_name", "relevant_experience", "industry/field"]
        }
    ],
    general: [
        {
            title: "Creative Writing",
            template:` Write a vivid, immersive, and original story in the [genre] genre, centered around [topic], written in the style of [style].

Make the narrative emotionally engaging, with well-developed characters, clear arcs, and rich world-building.

Match the tone, vocabulary, and pacing to the chosen style.

Use creative literary devices like imagery, symbolism, metaphor, or dialogue to enhance the atmosphere and emotional depth.

Include a strong opening hook, a satisfying climax, and a memorable or thought-provoking ending.

Ask me follow-up questions if needed to refine the setting, tone, character type, or length.`,
            placeholders: ["genre", "topic", "style"]
        },
        {
            title: "Email Composer",
            template: `Help me write a clear, professional email to [recipient] regarding [subject].

The tone should be [tone] (e.g., formal, friendly, persuasive, apologetic, appreciative).

Structure the email with:

A concise and appropriate greeting

A brief but informative introduction and context

The main message or request, clearly stated

A polite closing with next steps or a call to action if relevant

Use professional language and formatting, and ask follow-up questions if needed to clarify:

My role or relationship with the recipient

Any attachments, links, or references I should include

Whether this is a first email or a follow-up

What outcome or response I'm hoping for

Guide me to ensure the final email is appropriate, polished, and ready to send.`,
            placeholders: ["recipient", "subject", "tone"]
        }
    ],
    custom: customTemplates
};
