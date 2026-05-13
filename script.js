class AudioVisualizer {
    constructor() {
        this.audioContext = null;
        this.analyser = null;
        this.source = null;
        this.gainNode = null;
        this.audioBuffer = null;
        this.isPlaying = false;
        this.startTime = 0;
        this.startOffset = 0;
        this.duration = 0;
        this.frequencyData = null;
        this.timeData = null;
        this.bufferLength = 0;
        this.currentVisualMode = 'bars';
        this.nextVisualMode = null;
        this.transitionAlpha = 0;
        this.isTransitioning = false;
        this.lastFrameTime = 0;
        this.currentTheme = 'dark';
        this.themes = {
            dark: { bg: '#0a0a0f', primary: '#4a9eff', secondary: '#6366f1', accent: '#4ade80' },
            light: { bg: '#f0f4f8', primary: '#2563eb', secondary: '#7c3aed', accent: '#10b981' },
            rainbow: { bg: '#0a0a0f', primary: 'rainbow', secondary: 'rainbow', accent: 'rainbow' },
            mono: { bg: '#1a1a2e', primary: '#00ffff', secondary: '#00ffff', accent: '#00ffff' }
        };

        this.initElements();
        this.initCanvas();
        this.bindEvents();
        this.drawIdleState();
    }

    initElements() {
        this.canvas = document.getElementById('visualizer');
        this.ctx = this.canvas.getContext('2d');
        this.uploadArea = document.getElementById('uploadArea');
        this.fileInput = document.getElementById('fileInput');
        this.fileInfo = document.getElementById('fileInfo');
        this.playBtn = document.getElementById('playBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.stopBtn = document.getElementById('stopBtn');
        this.progressBar = document.getElementById('progressBar');
        this.currentTimeEl = document.getElementById('currentTime');
        this.totalTimeEl = document.getElementById('totalTime');
        this.volumeBar = document.getElementById('volumeBar');
        this.volumeValue = document.getElementById('volumeValue');
        this.visualMode = document.getElementById('visualMode');
        this.colorTheme = document.getElementById('colorTheme');
    }

    initCanvas() {
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
    }

    resizeCanvas() {
        const rect = this.canvas.getBoundingClientRect();
        this.canvas.width = rect.width * window.devicePixelRatio;
        this.canvas.height = rect.height * window.devicePixelRatio;
        this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        this.canvasWidth = rect.width;
        this.canvasHeight = rect.height;
    }

    bindEvents() {
        this.uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.uploadArea.classList.add('dragover');
        });

        this.uploadArea.addEventListener('dragleave', () => {
            this.uploadArea.classList.remove('dragover');
        });

        this.uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            this.uploadArea.classList.remove('dragover');
            if (e.dataTransfer.files.length > 0) {
                this.handleFile(e.dataTransfer.files[0]);
            }
        });

        this.fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleFile(e.target.files[0]);
            }
        });

        this.playBtn.addEventListener('click', () => this.play());
        this.pauseBtn.addEventListener('click', () => this.pause());
        this.stopBtn.addEventListener('click', () => this.stop());
        this.progressBar.addEventListener('input', (e) => this.seek(e.target.value));
        this.volumeBar.addEventListener('input', (e) => this.setVolume(e.target.value));
        this.visualMode.addEventListener('change', (e) => this.setVisualMode(e.target.value));
        this.colorTheme.addEventListener('change', (e) => this.setTheme(e.target.value));
    }

    async handleFile(file) {
        if (!file.type.startsWith('audio/')) {
            alert('请选择音频文件！');
            return;
        }

        this.fileInfo.textContent = `已加载: ${file.name}`;

        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.analyser = this.audioContext.createAnalyser();
            this.analyser.fftSize = 2048;
            this.gainNode = this.audioContext.createGain();
            this.analyser.connect(this.gainNode);
            this.gainNode.connect(this.audioContext.destination);
            
            this.bufferLength = this.analyser.frequencyBinCount;
            this.frequencyData = new Uint8Array(this.bufferLength);
            this.timeData = new Uint8Array(this.bufferLength);
        }

        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                this.audioBuffer = await this.audioContext.decodeAudioData(e.target.result);
                this.duration = this.audioBuffer.duration;
                this.totalTimeEl.textContent = this.formatTime(this.duration);
                this.enableControls();
                this.startOffset = 0;
                this.startVisualization();
            } catch (error) {
                alert('音频解码失败，请尝试其他文件！');
                console.error(error);
            }
        };
        reader.readAsArrayBuffer(file);
    }

    play() {
        if (this.isPlaying) return;
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }

        this.source = this.audioContext.createBufferSource();
        this.source.buffer = this.audioBuffer;
        this.source.connect(this.analyser);
        this.source.onended = () => {
            if (this.isPlaying && this.audioContext.currentTime - this.startTime >= this.duration) {
                this.stop();
            }
        };

        this.source.start(0, this.startOffset);
        this.startTime = this.audioContext.currentTime - this.startOffset;
        this.isPlaying = true;
    }

    pause() {
        if (!this.isPlaying) return;
        this.source.stop();
        this.startOffset = this.audioContext.currentTime - this.startTime;
        this.isPlaying = false;
    }

    stop() {
        if (this.source) {
            try { this.source.stop(); } catch (e) {}
        }
        this.isPlaying = false;
        this.startOffset = 0;
        this.progressBar.value = 0;
        this.currentTimeEl.textContent = '0:00';
    }

    seek(value) {
        const seekTime = (value / 100) * this.duration;
        if (this.isPlaying) {
            try { this.source.stop(); } catch (e) {}
            this.source = this.audioContext.createBufferSource();
            this.source.buffer = this.audioBuffer;
            this.source.connect(this.analyser);
            this.source.start(0, seekTime);
            this.startTime = this.audioContext.currentTime - seekTime;
        }
        this.startOffset = seekTime;
        this.currentTimeEl.textContent = this.formatTime(seekTime);
    }

    setVolume(value) {
        if (this.gainNode) {
            this.gainNode.gain.value = value / 100;
        }
        this.volumeValue.textContent = `${value}%`;
    }

    setVisualMode(mode) {
        if (mode === this.currentVisualMode) return;
        this.nextVisualMode = mode;
        this.isTransitioning = true;
        this.transitionAlpha = 0;
    }

    setTheme(theme) {
        this.currentTheme = theme;
    }

    enableControls() {
        this.playBtn.disabled = false;
        this.pauseBtn.disabled = false;
        this.stopBtn.disabled = false;
    }

    startVisualization() {
        const animate = (timestamp) => {
            requestAnimationFrame(animate);
            
            const deltaTime = timestamp - this.lastFrameTime;
            this.lastFrameTime = timestamp;
            
            this.updateProgress();
            this.draw(deltaTime);
        };
        requestAnimationFrame(animate);
    }

    updateProgress() {
        if (this.isPlaying && this.source) {
            const current = this.audioContext.currentTime - this.startTime;
            if (current <= this.duration) {
                this.progressBar.value = (current / this.duration) * 100;
                this.currentTimeEl.textContent = this.formatTime(current);
            }
        }
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    drawIdleState() {
        const theme = this.themes[this.currentTheme];
        this.ctx.fillStyle = theme.bg;
        this.ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        
        this.ctx.fillStyle = theme.primary;
        this.ctx.font = '20px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('请上传音频文件开始可视化', this.canvasWidth / 2, this.canvasHeight / 2);
    }

    draw(deltaTime = 16) {
        if (!this.analyser) {
            this.drawIdleState();
            return;
        }

        this.analyser.getByteFrequencyData(this.frequencyData);
        this.analyser.getByteTimeDomainData(this.timeData);

        const theme = this.themes[this.currentTheme];
        
        if (this.isTransitioning) {
            this.transitionAlpha += (deltaTime / 1000) * 2;
            if (this.transitionAlpha >= 1) {
                this.transitionAlpha = 1;
                this.currentVisualMode = this.nextVisualMode;
                this.nextVisualMode = null;
                this.isTransitioning = false;
            }
        }

        this.ctx.fillStyle = theme.bg;
        this.ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);

        if (this.isTransitioning) {
            this.ctx.globalAlpha = 1 - this.transitionAlpha;
            this.drawVisualization(this.currentVisualMode);
            this.ctx.globalAlpha = this.transitionAlpha;
            this.drawVisualization(this.nextVisualMode);
            this.ctx.globalAlpha = 1;
        } else {
            this.drawVisualization(this.currentVisualMode);
        }
    }

    drawVisualization(mode) {
        switch (mode) {
            case 'bars':
                this.drawBars();
                break;
            case 'wave':
                this.drawWave();
                break;
            case 'circle':
                this.drawCircle();
                break;
        }
    }

    getColor(index, total) {
        const theme = this.themes[this.currentTheme];
        if (theme.primary === 'rainbow') {
            const hue = (index / total) * 360;
            return `hsl(${hue}, 100%, 60%)`;
        }
        if (this.currentTheme === 'mono') {
            const alpha = 0.3 + (index / total) * 0.7;
            return `rgba(0, 255, 255, ${alpha})`;
        }
        const gradient = this.ctx.createLinearGradient(0, this.canvasHeight, 0, 0);
        gradient.addColorStop(0, theme.primary);
        gradient.addColorStop(1, theme.accent);
        return gradient;
    }

    drawBars() {
        const barCount = 64;
        const barWidth = (this.canvasWidth / barCount) - 2;
        const step = Math.floor(this.bufferLength / barCount);

        for (let i = 0; i < barCount; i++) {
            const value = this.frequencyData[i * step];
            const barHeight = (value / 255) * this.canvasHeight * 0.8;
            const x = i * (barWidth + 2);
            const y = this.canvasHeight - barHeight;

            this.ctx.fillStyle = this.getColor(i, barCount);
            this.ctx.fillRect(x, y, barWidth, barHeight);
            
            this.ctx.shadowColor = this.getColor(i, barCount);
            this.ctx.shadowBlur = 10;
            this.ctx.fillRect(x, y, barWidth, barHeight);
            this.ctx.shadowBlur = 0;
        }
    }

    drawWave() {
        this.ctx.lineWidth = 3;
        this.ctx.strokeStyle = this.getColor(0.5, 1);
        this.ctx.shadowColor = this.getColor(0.5, 1);
        this.ctx.shadowBlur = 15;
        this.ctx.beginPath();

        const sliceWidth = this.canvasWidth / this.bufferLength;
        let x = 0;

        for (let i = 0; i < this.bufferLength; i++) {
            const v = this.timeData[i] / 128.0;
            const y = (v * this.canvasHeight) / 2;

            if (i === 0) {
                this.ctx.moveTo(x, y);
            } else {
                this.ctx.lineTo(x, y);
            }

            x += sliceWidth;
        }

        this.ctx.lineTo(this.canvasWidth, this.canvasHeight / 2);
        this.ctx.stroke();
        this.ctx.shadowBlur = 0;
    }

    drawCircle() {
        const centerX = this.canvasWidth / 2;
        const centerY = this.canvasHeight / 2;
        const radius = Math.min(centerX, centerY) * 0.6;
        const N = Math.floor(this.bufferLength / 4);

        for (let i = 0; i < N; i++) {
            const value = this.frequencyData[i];
            const barLength = (value / 255) * radius * 0.8;
            const angle = (i / N) * 2 * Math.PI;

            const x1 = centerX + Math.cos(angle) * radius;
            const y1 = centerY + Math.sin(angle) * radius;
            const x2 = centerX + Math.cos(angle) * (radius + barLength);
            const y2 = centerY + Math.sin(angle) * (radius + barLength);

            this.ctx.beginPath();
            this.ctx.moveTo(x1, y1);
            this.ctx.lineTo(x2, y2);
            this.ctx.strokeStyle = this.getColor(i, N);
            this.ctx.lineWidth = 3;
            this.ctx.shadowColor = this.getColor(i, N);
            this.ctx.shadowBlur = 8;
            this.ctx.stroke();
        }
        this.ctx.shadowBlur = 0;

        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, radius * 0.1, 0, Math.PI * 2);
        this.ctx.fillStyle = this.getColor(0.5, 1);
        this.ctx.fill();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new AudioVisualizer();
});
