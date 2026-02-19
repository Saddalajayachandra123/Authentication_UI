class EliteAuthUI {
    constructor() {
        this.currentForm = 'login';
        this.users = this.loadUsers();
        this.currentUser = this.loadCurrentUser();
        this.initParticles();
        this.init();
    }

    init() {
        this.bindEvents();
        this.initTheme();
        this.checkSession();
        this.initAnimations();
    }

    loadUsers() {
        const stored = localStorage.getItem('eliteUsers');
        return stored ? JSON.parse(stored) : [{
            id: 1,
            firstName: 'Elite',
            lastName: 'User',
            email: 'demo@elite.com',
            password: 'Elite123!@#',
            created: Date.now()
        }];
    }

    loadCurrentUser() {
        const stored = localStorage.getItem('eliteCurrentUser');
        return stored ? JSON.parse(stored) : null;
    }

    saveUsers() {
        localStorage.setItem('eliteUsers', JSON.stringify(this.users));
    }

    bindEvents() {
        // Form switching
        document.querySelectorAll('[data-target]').forEach(el => {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                this.switchForm(e.target.dataset.target);
            });
        });

        // Form submissions
        document.getElementById('loginForm').addEventListener('submit', (e) => this.handleLogin(e));
        document.getElementById('signupForm').addEventListener('submit', (e) => this.handleSignup(e));
        document.getElementById('forgotForm').addEventListener('submit', (e) => this.handleForgot(e));
        document.getElementById('resetForm').addEventListener('submit', (e) => this.handleReset(e));

        // Password toggles
        document.querySelectorAll('.toggle-password').forEach(btn => {
            btn.addEventListener('click', (e) => this.togglePassword(e));
        });

        // Password strength
        document.getElementById('signupPassword')?.addEventListener('input', (e) => this.updateStrength(e.target));
        document.getElementById('newPassword')?.addEventListener('input', (e) => this.updateStrength(e.target));

        // Social logins
        document.querySelectorAll('.social-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleSocial(e));
        });

        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());

        // Logout
        document.getElementById('logoutBtn')?.addEventListener('click', () => this.logout());

        // Input animations
        document.querySelectorAll('input').forEach(input => {
            input.addEventListener('focus', (e) => this.onInputFocus(e.target));
            input.addEventListener('blur', (e) => this.onInputBlur(e.target));
        });

        // Real-time validation
        document.getElementById('loginEmail')?.addEventListener('blur', (e) => this.validateEmail(e.target));
        document.getElementById('signupEmail')?.addEventListener('blur', (e) => this.validateEmail(e.target));
        document.getElementById('forgotEmail')?.addEventListener('blur', (e) => this.validateEmail(e.target));
        document.getElementById('confirmPassword')?.addEventListener('blur', (e) => this.validateMatch(e.target, 'signupPassword'));
        document.getElementById('confirmNewPassword')?.addEventListener('blur', (e) => this.validateMatch(e.target, 'newPassword'));
    }

    switchForm(target) {
        const current = document.querySelector('.card-face.active');
        const next = document.querySelector(`.card-face[data-form="${target}"]`);
        
        if (!next || current === next) return;

        const forms = ['login', 'signup', 'forgot', 'reset'];
        const currentIndex = forms.indexOf(current.dataset.form);
        const nextIndex = forms.indexOf(target);

        current.classList.add(nextIndex > currentIndex ? 'exit-left' : 'exit-right');
        current.classList.remove('active');

        setTimeout(() => {
            current.classList.remove('exit-left', 'exit-right');
            next.classList.add('active');
            this.clearErrors();
        }, 300);

        this.currentForm = target;
    }

    async handleLogin(e) {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        const remember = document.getElementById('rememberMe').checked;

        if (!this.validateLoginForm(email, password)) return;

        this.setLoading(e.target, true);
        await this.delay(1500);

        const user = this.users.find(u => u.email === email && u.password === password);

        if (user) {
            this.currentUser = user;
            localStorage.setItem('eliteCurrentUser', JSON.stringify(user));
            if (remember) localStorage.setItem('eliteRemember', email);
            
            this.showNotification('Success!', 'Welcome back to Elite Auth', 'success');
            this.setLoading(e.target, false);
            
            setTimeout(() => this.showDashboard(), 800);
        } else {
            this.showNotification('Login Failed', 'Invalid credentials. Try demo@elite.com / Elite123!@#', 'error');
            this.setLoading(e.target, false);
        }
    }

    async handleSignup(e) {
        e.preventDefault();
        const firstName = document.getElementById('firstName').value;
        const lastName = document.getElementById('lastName').value;
        const email = document.getElementById('signupEmail').value;
        const password = document.getElementById('signupPassword').value;
        const confirm = document.getElementById('confirmPassword').value;
        const agree = document.getElementById('agreeTerms').checked;

        if (!this.validateSignupForm(firstName, lastName, email, password, confirm, agree)) return;

        this.setLoading(e.target, true);
        await this.delay(2000);

        if (this.users.find(u => u.email === email)) {
            this.showNotification('Error', 'Email already registered', 'error');
            this.setLoading(e.target, false);
            return;
        }

        const newUser = {
            id: Date.now(),
            firstName,
            lastName,
            email,
            password,
            created: Date.now()
        };

        this.users.push(newUser);
        this.saveUsers();

        this.showNotification('Success!', 'Account created successfully', 'success');
        this.setLoading(e.target, false);

        setTimeout(() => {
            this.switchForm('login');
            document.getElementById('loginEmail').value = email;
        }, 1500);
    }

    async handleForgot(e) {
        e.preventDefault();
        const email = document.getElementById('forgotEmail').value;

        if (!this.validateEmail(document.getElementById('forgotEmail'))) return;

        this.setLoading(e.target, true);
        await this.delay(1500);

        const user = this.users.find(u => u.email === email);

        if (user) {
            localStorage.setItem('eliteResetEmail', email);
            this.showNotification('Success!', 'Reset link sent to your email', 'success');
            this.setLoading(e.target, false);
            setTimeout(() => this.switchForm('reset'), 1500);
        } else {
            this.showNotification('Error', 'Email not found', 'error');
            this.setLoading(e.target, false);
        }
    }

    async handleReset(e) {
        e.preventDefault();
        const newPassword = document.getElementById('newPassword').value;
        const confirm = document.getElementById('confirmNewPassword').value;

        if (!this.validateResetForm(newPassword, confirm)) return;

        this.setLoading(e.target, true);
        await this.delay(1500);

        const email = localStorage.getItem('eliteResetEmail');
        const userIndex = this.users.findIndex(u => u.email === email);

        if (userIndex !== -1) {
            this.users[userIndex].password = newPassword;
            this.saveUsers();
            localStorage.removeItem('eliteResetEmail');

            this.showNotification('Success!', 'Password updated successfully', 'success');
            this.setLoading(e.target, false);

            setTimeout(() => {
                this.switchForm('login');
                document.getElementById('loginEmail').value = email;
            }, 1500);
        } else {
            this.showNotification('Error', 'Reset session expired', 'error');
            this.setLoading(e.target, false);
        }
    }

    handleSocial(e) {
        const provider = e.currentTarget.dataset.provider;
        this.showNotification('Demo Mode', `${provider} login is simulated only`, 'error');
    }

    validateLoginForm(email, password) {
        let valid = true;
        if (!this.isValidEmail(email)) {
            this.showError(document.getElementById('loginEmail'), 'Invalid email format');
            valid = false;
        }
        if (!password) {
            this.showError(document.getElementById('loginPassword'), 'Password required');
            valid = false;
        }
        return valid;
    }

    validateSignupForm(firstName, lastName, email, password, confirm, agree) {
        let valid = true;
        if (!firstName.trim()) {
            this.showError(document.getElementById('firstName'), 'First name required');
            valid = false;
        }
        if (!lastName.trim()) {
            this.showError(document.getElementById('lastName'), 'Last name required');
            valid = false;
        }
        if (!this.isValidEmail(email)) {
            this.showError(document.getElementById('signupEmail'), 'Invalid email format');
            valid = false;
        }
        if (!this.isStrongPassword(password)) {
            this.showError(document.getElementById('signupPassword'), 'Password too weak');
            valid = false;
        }
        if (password !== confirm) {
            this.showError(document.getElementById('confirmPassword'), 'Passwords do not match');
            valid = false;
        }
        if (!agree) {
            this.showNotification('Error', 'Please agree to terms', 'error');
            valid = false;
        }
        return valid;
    }

    validateResetForm(password, confirm) {
        let valid = true;
        if (!this.isStrongPassword(password)) {
            this.showError(document.getElementById('newPassword'), 'Password too weak');
            valid = false;
        }
        if (password !== confirm) {
            this.showError(document.getElementById('confirmNewPassword'), 'Passwords do not match');
            valid = false;
        }
        return valid;
    }

    validateEmail(input) {
        const valid = this.isValidEmail(input.value);
        if (!valid) {
            this.showError(input, 'Invalid email format');
        } else {
            this.hideError(input);
        }
        return valid;
    }

    validateMatch(input, matchId) {
        const match = document.getElementById(matchId).value;
        const valid = input.value === match;
        if (!valid) {
            this.showError(input, 'Passwords do not match');
        } else {
            this.hideError(input);
        }
        return valid;
    }

    isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    isStrongPassword(password) {
        return password.length >= 8 &&
               /[a-z]/.test(password) &&
               /[A-Z]/.test(password) &&
               /[0-9]/.test(password) &&
               /[^A-Za-z0-9]/.test(password);
    }

    updateStrength(input) {
        const password = input.value;
        const container = input.closest('.input-group');
        const bars = container.querySelectorAll('.strength-bars .bar');
        const text = container.querySelector('.strength-text');

        let strength = 0;
        if (password.length >= 8) strength++;
        if (/[a-z]/.test(password)) strength++;
        if (/[A-Z]/.test(password)) strength++;
        if (/[0-9]/.test(password)) strength++;
        if (/[^A-Za-z0-9]/.test(password)) strength++;

        const colors = ['#ef4444', '#f59e0b', '#eab308', '#10b981', '#059669'];
        const labels = ['Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'];

        bars.forEach((bar, i) => {
            if (i < Math.ceil(strength * 0.8)) {
                bar.style.background = colors[strength - 1] || colors[0];
            } else {
                bar.style.background = 'rgba(255, 255, 255, 0.2)';
            }
        });

        text.textContent = labels[strength - 1] || 'Very Weak';
        text.style.color = colors[strength - 1] || colors[0];
    }

    togglePassword(e) {
        const btn = e.currentTarget;
        const input = btn.parentElement.querySelector('input');
        const icon = btn.querySelector('i');

        if (input.type === 'password') {
            input.type = 'text';
            icon.classList.replace('fa-eye', 'fa-eye-slash');
        } else {
            input.type = 'password';
            icon.classList.replace('fa-eye-slash', 'fa-eye');
        }

        this.createRipple(btn, e);
    }

    showError(input, message) {
        const group = input.closest('.input-group');
        const error = group.querySelector('.error-msg');
        error.textContent = message;
        error.classList.add('show');
        input.style.borderColor = '#ef4444';
    }

    hideError(input) {
        const group = input.closest('.input-group');
        const error = group.querySelector('.error-msg');
        error.classList.remove('show');
        input.style.borderColor = '';
    }

    clearErrors() {
        document.querySelectorAll('.error-msg').forEach(el => el.classList.remove('show'));
        document.querySelectorAll('input').forEach(el => el.style.borderColor = '');
    }

    setLoading(form, loading) {
        const btn = form.querySelector('.submit-btn');
        btn.classList.toggle('loading', loading);
        btn.disabled = loading;
    }

    showNotification(title, message, type) {
        const container = document.getElementById('notificationContainer');
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div class="notification-icon">
                <i class="fas fa-${type === 'success' ? 'check' : 'exclamation-circle'}"></i>
            </div>
            <div class="notification-content">
                <div class="notification-title">${title}</div>
                <div class="notification-message">${message}</div>
            </div>
        `;

        container.appendChild(notification);
        setTimeout(() => notification.classList.add('show'), 100);

        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 400);
        }, 4000);
    }

    showDashboard() {
        const authContainer = document.getElementById('authContainer');
        const dashboardContainer = document.getElementById('dashboardContainer');
        const userName = document.getElementById('userName');

        authContainer.classList.add('hide');
        
        setTimeout(() => {
            authContainer.style.display = 'none';
            dashboardContainer.classList.add('show');
            userName.textContent = this.currentUser.firstName;
        }, 600);
    }

    logout() {
        localStorage.removeItem('eliteCurrentUser');
        this.currentUser = null;

        const authContainer = document.getElementById('authContainer');
        const dashboardContainer = document.getElementById('dashboardContainer');

        dashboardContainer.classList.remove('show');

        setTimeout(() => {
            authContainer.style.display = 'block';
            authContainer.classList.remove('hide');
            this.switchForm('login');
            this.showNotification('Logged Out', 'See you soon!', 'success');
        }, 600);
    }

    checkSession() {
        if (this.currentUser) {
            document.getElementById('authContainer').style.display = 'none';
            document.getElementById('dashboardContainer').classList.add('show');
            document.getElementById('userName').textContent = this.currentUser.firstName;
        }

        const remembered = localStorage.getItem('eliteRemember');
        if (remembered) {
            document.getElementById('loginEmail').value = remembered;
            document.getElementById('rememberMe').checked = true;
        }
    }

    onInputFocus(input) {
        const container = input.closest('.input-container');
        container.style.transform = 'scale(1.02)';
    }

    onInputBlur(input) {
        const container = input.closest('.input-container');
        container.style.transform = '';
    }

    createRipple(element, event) {
        const ripple = document.createElement('span');
        const rect = element.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = event.clientX - rect.left - size / 2;
        const y = event.clientY - rect.top - size / 2;

        ripple.style.cssText = `
            position: absolute;
            width: ${size}px;
            height: ${size}px;
            left: ${x}px;
            top: ${y}px;
            background: rgba(255, 255, 255, 0.5);
            border-radius: 50%;
            transform: scale(0);
            animation: ripple 0.6s ease-out;
            pointer-events: none;
        `;

        const style = document.createElement('style');
        style.textContent = `
            @keyframes ripple {
                to {
                    transform: scale(4);
                    opacity: 0;
                }
            }
        `;
        if (!document.querySelector('style[data-ripple]')) {
            style.setAttribute('data-ripple', '');
            document.head.appendChild(style);
        }

        element.style.position = 'relative';
        element.style.overflow = 'hidden';
        element.appendChild(ripple);

        setTimeout(() => ripple.remove(), 600);
    }

    initTheme() {
        const saved = localStorage.getItem('eliteTheme') || 'light';
        document.documentElement.setAttribute('data-theme', saved);
    }

    toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('eliteTheme', next);
    }

    initAnimations() {
        document.querySelectorAll('.submit-btn, .social-btn, .action-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (!btn.classList.contains('loading')) {
                    this.createRipple(btn, e);
                }
            });
        });
    }

    initParticles() {
        const canvas = document.getElementById('particleCanvas');
        const ctx = canvas.getContext('2d');
        
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        const particles = [];
        const particleCount = 80;

        class Particle {
            constructor() {
                this.x = Math.random() * canvas.width;
                this.y = Math.random() * canvas.height;
                this.size = Math.random() * 3 + 1;
                this.speedX = Math.random() * 1 - 0.5;
                this.speedY = Math.random() * 1 - 0.5;
                this.opacity = Math.random() * 0.5 + 0.2;
            }

            update() {
                this.x += this.speedX;
                this.y += this.speedY;

                if (this.x > canvas.width) this.x = 0;
                if (this.x < 0) this.x = canvas.width;
                if (this.y > canvas.height) this.y = 0;
                if (this.y < 0) this.y = canvas.height;
            }

            draw() {
                ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        for (let i = 0; i < particleCount; i++) {
            particles.push(new Particle());
        }

        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            particles.forEach(particle => {
                particle.update();
                particle.draw();
            });

            // Connect nearby particles
            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const dx = particles[i].x - particles[j].x;
                    const dy = particles[i].y - particles[j].y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < 120) {
                        ctx.strokeStyle = `rgba(255, 255, 255, ${0.1 * (1 - distance / 120)})`;
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(particles[i].x, particles[i].y);
                        ctx.lineTo(particles[j].x, particles[j].y);
                        ctx.stroke();
                    }
                }
            }

            requestAnimationFrame(animate);
        };

        animate();

        window.addEventListener('resize', () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        });
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    new EliteAuthUI();
});

// Add parallax effect
document.addEventListener('mousemove', (e) => {
    const cards = document.querySelectorAll('.auth-card, .dashboard-card');
    const x = (e.clientX / window.innerWidth - 0.5) * 20;
    const y = (e.clientY / window.innerHeight - 0.5) * 20;
    
    cards.forEach(card => {
        card.style.transform = `perspective(1000px) rotateY(${x}deg) rotateX(${-y}deg)`;
    });
});

// Reset transform on mouse leave
document.addEventListener('mouseleave', () => {
    const cards = document.querySelectorAll('.auth-card, .dashboard-card');
    cards.forEach(card => {
        card.style.transform = '';
    });
});