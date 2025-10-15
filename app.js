// CLSU Emergency Response App
class CLSUEmergencyApp {
    constructor() {
        this.currentScreen = 'home';
        this.alertHistory = [];
        this.isMapLoaded = false;
        this.lastAlertTime = null;
        
        this.init();
    }

    init() {
        this.bindEvents();
        
        // Show home screen immediately - no loading delay
        this.showScreen('home');
    }

    // Loading screen methods removed - immediate display

    bindEvents() {
        // SOS Button
        const sosButton = document.getElementById('sos-button');
        sosButton.addEventListener('click', () => this.handleSOSAlert());

        // Navigation
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            item.addEventListener('click', () => {
                const screen = item.getAttribute('data-screen');
                // Map navigation should go to final-map screen if alert has been sent
                if (screen === 'final-map' && this.lastAlertTime) {
                    this.showScreen('final-map');
                } else if (screen === 'final-map' && !this.lastAlertTime) {
                    // If no alert sent, go to regular map
                    this.showScreen('map');
                } else {
                    this.showScreen(screen);
                }
            });
        });

        // Map actions
        document.getElementById('send-another-alert')?.addEventListener('click', () => this.handleSOSAlert());
        document.getElementById('refresh-location')?.addEventListener('click', () => this.refreshLocation());
        
        // Map view toggle
        document.getElementById('street-view')?.addEventListener('click', () => this.switchMapView('street'));
        document.getElementById('satellite-view')?.addEventListener('click', () => this.switchMapView('satellite'));
        
        // Interactive map controls
        document.getElementById('zoom-in')?.addEventListener('click', () => this.handleMapZoom('in'));
        document.getElementById('zoom-out')?.addEventListener('click', () => this.handleMapZoom('out'));
        
        // Campus landmarks interaction
        const landmarks = document.querySelectorAll('.campus-landmark');
        landmarks.forEach(landmark => {
            landmark.addEventListener('click', () => this.showLandmarkInfo(landmark));
        });

        // Confirmation actions (original)
        document.getElementById('call-security-direct')?.addEventListener('click', () => this.callContact('University Security Force', '09157115658'));
        document.getElementById('go-back-home')?.addEventListener('click', () => this.showScreen('home'));
        
        // Success screen actions
        document.getElementById('call-security-success')?.addEventListener('click', () => this.callContact('University Security Force', '09157115658'));
        document.getElementById('go-back-home-success')?.addEventListener('click', () => this.showScreen('home'));
        
        // Final map actions
        document.getElementById('send-another-alert-final')?.addEventListener('click', () => this.handleSOSAlert());

        // Contact buttons
        const contactButtons = document.querySelectorAll('.contact-call-btn');
        contactButtons.forEach(button => {
            button.addEventListener('click', () => {
                const name = button.getAttribute('data-name');
                const number = button.getAttribute('data-number');
                this.callContact(name, number);
            });
        });

        // Modal close buttons
        const modalCloses = document.querySelectorAll('.modal-close');
        modalCloses.forEach(close => {
            close.addEventListener('click', () => this.closeModals());
        });

        // End call button
        document.getElementById('end-call')?.addEventListener('click', () => this.endCall());

        // Clear history button
        document.getElementById('clear-all-history')?.addEventListener('click', () => this.clearAllHistory());
        
        // Individual delete buttons will be handled via onclick in HTML

        // Modal background clicks
        const modals = document.querySelectorAll('.modal');
        modals.forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModals();
                }
            });
        });
    }

    showScreen(screenName) {
        // Hide all screens
        const screens = document.querySelectorAll('.screen');
        screens.forEach(screen => {
            screen.classList.remove('active');
        });

        // Show target screen
        const targetScreen = document.getElementById(`${screenName}-screen`);
        if (targetScreen) {
            targetScreen.classList.add('active');
            this.currentScreen = screenName;
        }

        // Update navigation
        this.updateNavigation(screenName);

        // Handle screen-specific logic
        this.handleScreenLoad(screenName);
    }

    updateNavigation(activeScreen) {
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            item.classList.remove('active');
            if (item.getAttribute('data-screen') === activeScreen) {
                item.classList.add('active');
            }
        });
    }

    handleScreenLoad(screenName) {
        switch (screenName) {
            case 'map':
                this.loadMap();
                this.updateMapTimestamp();
                break;
            case 'history':
                this.updateHistoryDisplay();
                break;
            case 'confirmation':
                this.updateConfirmationScreen();
                break;
            case 'location-shared':
                this.startLocationSharingProcess();
                break;
            case 'success-confirmation':
                this.updateSuccessConfirmationScreen();
                break;
            case 'final-map':
                this.updateFinalMapScreen();
                break;
        }
    }

    loadMap() {
        if (this.isMapLoaded) {
            // Map already loaded, just update timestamp
            this.updateMapTimestamp();
            return;
        }

        const mapLoading = document.getElementById('map-loading');
        const mapPlaceholder = document.getElementById('map-placeholder');

        // Show loading state
        if (mapLoading) mapLoading.style.display = 'flex';
        if (mapPlaceholder) mapPlaceholder.style.display = 'none';

        // Load map immediately - no delay
        if (mapLoading) mapLoading.style.display = 'none';
        if (mapPlaceholder) mapPlaceholder.style.display = 'block';
        this.isMapLoaded = true;
        this.initializeMapInteractions();
    }

    initializeMapInteractions() {
        // Initialize map drag functionality
        this.initMapDrag();
        
        // Set initial zoom level
        this.currentZoom = 1;
        this.maxZoom = 3;
        this.minZoom = 0.5;
        
            // Initialize map view (default to street view)
        this.currentMapView = 'street';
        
        // Add building hover effects
        this.addBuildingInteractions();
        
        // Update map timestamp
        this.updateMapTimestamp();
    }

    initMapDrag() {
        const mapContainer = document.getElementById('map-placeholder');
        if (!mapContainer) return;
        
        let isDragging = false;
        let startX, startY;
        
        // Initialize drag state
        this.mapDragState = {
            x: 0,
            y: 0
        };

        mapContainer.addEventListener('mousedown', (e) => {
            isDragging = true;
            startX = e.clientX - this.mapDragState.x;
            startY = e.clientY - this.mapDragState.y;
            mapContainer.style.cursor = 'grabbing';
            e.preventDefault();
        });

        mapContainer.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            e.preventDefault();
            
            this.mapDragState.x = e.clientX - startX;
            this.mapDragState.y = e.clientY - startY;
            
            // Limit drag boundaries
            const maxDrag = 80;
            this.mapDragState.x = Math.max(-maxDrag, Math.min(maxDrag, this.mapDragState.x));
            this.mapDragState.y = Math.max(-maxDrag, Math.min(maxDrag, this.mapDragState.y));
            
            mapContainer.style.transform = `translate(${this.mapDragState.x}px, ${this.mapDragState.y}px) scale(${this.currentZoom})`;
        });

        mapContainer.addEventListener('mouseup', () => {
            isDragging = false;
            mapContainer.style.cursor = 'grab';
        });

        mapContainer.addEventListener('mouseleave', () => {
            isDragging = false;
            mapContainer.style.cursor = 'grab';
        });

        // Touch support for mobile
        mapContainer.addEventListener('touchstart', (e) => {
            isDragging = true;
            const touch = e.touches[0];
            startX = touch.clientX - this.mapDragState.x;
            startY = touch.clientY - this.mapDragState.y;
            e.preventDefault();
        });

        mapContainer.addEventListener('touchmove', (e) => {
            if (!isDragging) return;
            e.preventDefault();
            
            const touch = e.touches[0];
            this.mapDragState.x = touch.clientX - startX;
            this.mapDragState.y = touch.clientY - startY;
            
            const maxDrag = 80;
            this.mapDragState.x = Math.max(-maxDrag, Math.min(maxDrag, this.mapDragState.x));
            this.mapDragState.y = Math.max(-maxDrag, Math.min(maxDrag, this.mapDragState.y));
            
            mapContainer.style.transform = `translate(${this.mapDragState.x}px, ${this.mapDragState.y}px) scale(${this.currentZoom})`;
        });

        mapContainer.addEventListener('touchend', () => {
            isDragging = false;
        });

        mapContainer.style.cursor = 'grab';
    }

    handleMapZoom(direction) {
        const mapContainer = document.getElementById('map-placeholder');
        
        if (direction === 'in' && this.currentZoom < this.maxZoom) {
            this.currentZoom += 0.2;
        } else if (direction === 'out' && this.currentZoom > this.minZoom) {
            this.currentZoom -= 0.2;
        }
        
        this.currentZoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.currentZoom));
        
        const translatePart = `translate(${this.mapDragState.x || 0}px, ${this.mapDragState.y || 0}px)`;
        mapContainer.style.transform = `${translatePart} scale(${this.currentZoom})`;
        mapContainer.style.transition = 'transform 0.3s ease';
        
        setTimeout(() => {
            mapContainer.style.transition = '';
        }, 300);

        // Add haptic feedback
        addHapticFeedback('light');
    }
    
    resetMapPosition() {
        const mapContainer = document.getElementById('map-placeholder');
        if (mapContainer) {
            this.mapDragState = { x: 0, y: 0 };
            this.currentZoom = 1;
            mapContainer.style.transform = `translate(0px, 0px) scale(1)`;
            mapContainer.style.transition = 'transform 0.3s ease';
            
            setTimeout(() => {
                mapContainer.style.transition = '';
            }, 300);
        }
    }

    showLandmarkInfo(landmarkElement) {
        const landmarkType = landmarkElement.getAttribute('data-landmark');
        const landmarkNames = {
            'park': 'Lingap Kalikasan Park',
            'hall': "Reimer's Hall",
            'oval': 'CLSU Oval'
        };
        
        const landmarkDescriptions = {
            'park': 'Main campus park and garden area. A peaceful green space with native plants and trees for students and faculty to relax and study.',
            'hall': 'Historic academic building and conference center. Houses administrative offices and serves as a venue for important university events.',
            'oval': 'Track and field sports complex. Features a 400-meter running track and serves as the center for athletic activities and sports events.'
        };
        
        // Highlight the selected landmark
        document.querySelectorAll('.campus-landmark').forEach(l => l.classList.remove('active'));
        landmarkElement.classList.add('active');
        
        // Show landmark info (could be expanded to show in a modal)
        console.log(`Selected: ${landmarkNames[landmarkType]} - ${landmarkDescriptions[landmarkType]}`);
        
        // Add haptic feedback
        addHapticFeedback('medium');
    }

    updateMapTimestamp() {
        const timestampElement = document.getElementById('map-timestamp');
        if (this.lastAlertTime) {
            timestampElement.textContent = `Last alert sent: ${this.formatTimestamp(this.lastAlertTime)}`;
        } else {
            timestampElement.textContent = 'Last updated: ' + this.formatTimestamp(new Date());
        }
    }

    refreshLocation() {
        const refreshBtn = document.getElementById('refresh-location');
        if (!refreshBtn) return;
        
        const originalText = refreshBtn.innerHTML;
        
        refreshBtn.innerHTML = '<span class="btn-icon">⏳</span> Updating...';
        refreshBtn.disabled = true;

        // Reset map position and refresh
        this.resetMapPosition();
        
        // Update immediately - no artificial delay
        refreshBtn.innerHTML = originalText;
        refreshBtn.disabled = false;
        this.updateMapTimestamp();
        addHapticFeedback('light');
    }

    handleSOSAlert() {
        // Record the alert immediately
        const alertTime = new Date();
        this.lastAlertTime = alertTime;
        
        // Add to history with updated data matching screenshots
        const alertData = {
            id: Date.now(),
            timestamp: alertTime,
            location: 'CLSU Administration Building',
            coordinates: '15.7350°N, 120.93800°E',
            address: 'Science City of Muñoz, Nueva Ecija, Philippines',
            landmark: 'SU Administration Building',
            contacts: ['University Security Force', 'CLSU Infirmary'],
            status: 'Sent Successfully',
            alertId: 'CLSU-333596-313',
            alertType: 'Emergency SOS'
        };
        
        this.alertHistory.unshift(alertData);
        
        console.log('Emergency alert created:', alertData);
        
        // NEW FLOW: Start with Emergency Location Shared screen
        this.showScreen('location-shared');
        
        // Add haptic feedback
        addHapticFeedback('emergency');
    }

    startLocationSharingProcess() {
        // Show the emergency alert popup after 1 second
        setTimeout(() => {
            const alertPopup = document.getElementById('emergency-alert-popup');
            if (alertPopup) {
                alertPopup.style.display = 'block';
            }
        }, 1000);
        
        // After processing (3 seconds total), go to success confirmation
        setTimeout(() => {
            this.showScreen('success-confirmation');
        }, 3000);
    }
    
    updateSuccessConfirmationScreen() {
        // Update timestamp with current time
        const successTimestamp = document.getElementById('success-timestamp');
        if (successTimestamp && this.lastAlertTime) {
            successTimestamp.textContent = this.formatTimestamp(this.lastAlertTime);
        }
    }
    
    updateFinalMapScreen() {
        // Update timestamp with current time
        const finalTimestamp = document.getElementById('final-timestamp');
        if (finalTimestamp && this.lastAlertTime) {
            finalTimestamp.textContent = this.formatTimestamp(this.lastAlertTime);
        }
    }

    showLocationSharing() {
        const confirmationOverlay = document.getElementById('map-confirmation-overlay');
        const confirmationMessage = confirmationOverlay.querySelector('.confirmation-message');
        
        if (!confirmationOverlay || !confirmationMessage) return;
        
        // Update message for location sharing in progress
        confirmationMessage.innerHTML = `
            <span class="confirmation-icon">🔄</span>
            <span class="confirmation-text">Sharing location...</span>
        `;
        
        confirmationOverlay.style.display = 'block';
    }
    
    showLocationSharedSuccess() {
        const confirmationOverlay = document.getElementById('map-confirmation-overlay');
        const confirmationMessage = confirmationOverlay.querySelector('.confirmation-message');
        
        if (!confirmationOverlay || !confirmationMessage) return;
        
        // Update message for location sharing success
        confirmationMessage.innerHTML = `
            <span class="confirmation-icon">📍</span>
            <span class="confirmation-text">Location shared successfully</span>
        `;
    }
    
    showEmergencyAlertConfirmation() {
        const confirmationOverlay = document.getElementById('map-confirmation-overlay');
        const confirmationMessage = confirmationOverlay.querySelector('.confirmation-message');
        
        if (!confirmationOverlay || !confirmationMessage) return;
        
        // Update message for final emergency alert confirmation
        confirmationMessage.innerHTML = `
            <span class="confirmation-icon">✓</span>
            <span class="confirmation-text">Emergency alert sent successfully</span>
        `;
        
        // Show additional details after main confirmation
        setTimeout(() => {
            confirmationMessage.innerHTML = `
                <span class="confirmation-icon">✓</span>
                <span class="confirmation-text">Security staff has been notified of your emergency</span>
            `;
        }, 2000);
        
        // Hide after 5 seconds total
        setTimeout(() => {
            confirmationOverlay.style.display = 'none';
        }, 7000);
    }



    showAlertSendingModal() {
        const alertModal = document.getElementById('alert-modal');
        if (alertModal) {
            alertModal.classList.add('active');
        }
    }

    switchMapView(viewType) {
        const streetBtn = document.getElementById('street-view');
        const satelliteBtn = document.getElementById('satellite-view');
        const mapBackground = document.querySelector('.map-background');
        
        // Update button states
        streetBtn.classList.toggle('active', viewType === 'street');
        satelliteBtn.classList.toggle('active', viewType === 'satellite');
        
        // Change map appearance
        if (viewType === 'satellite') {
            mapBackground.style.background = 'linear-gradient(45deg, #8B7355 0%, #A0956B 50%, #7A8471 100%)';
            mapBackground.style.backgroundImage = 'radial-gradient(circle at 30% 70%, rgba(34, 139, 34, 0.3) 0%, transparent 50%)';
        } else {
            mapBackground.style.background = '#f0f4f0';
            mapBackground.style.backgroundImage = 'none';
        }
        
        addHapticFeedback('light');
    }

    updateConfirmationScreen() {
        // Update alert timestamp in confirmation screen if accessed via navigation
        if (this.lastAlertTime) {
            const alertTimestampElement = document.getElementById('alert-timestamp');
            if (alertTimestampElement) {
                alertTimestampElement.textContent = this.formatTimestamp(this.lastAlertTime);
            }
        }
    }

    callContact(name, number) {
        const callModal = document.getElementById('call-modal');
        const contactNameElement = document.getElementById('call-contact-name');
        const contactNumberElement = document.getElementById('call-contact-number');
        const callStatusText = document.getElementById('call-status-text');
        const callTimer = document.getElementById('call-timer');

        // Set contact info
        contactNameElement.textContent = name;
        contactNumberElement.textContent = number;
        
        // Reset call state
        callStatusText.textContent = 'Calling...';
        callTimer.textContent = '00:00';
        
        // Show modal
        callModal.classList.add('active');
        
        // Start realistic call sequence
        this.startRealisticCallSequence();
        
        // Add haptic feedback
        addHapticFeedback('medium');
    }
    
    startRealisticCallSequence() {
        const callStatusText = document.getElementById('call-status-text');
        const callTimer = document.getElementById('call-timer');
        const statusDot = document.querySelector('.status-dot');
        
        let callSeconds = 0;
        let callInterval;
        
        // Phase 1: Connecting (2-3 seconds)
        setTimeout(() => {
            callStatusText.textContent = 'Connecting...';
            statusDot.style.background = '#ffaa00';
        }, 1500);
        
        // Phase 2: Connected and start timer
        setTimeout(() => {
            callStatusText.textContent = 'Connected';
            statusDot.style.background = '#00ff00';
            
            // Start call timer
            callInterval = setInterval(() => {
                callSeconds++;
                const minutes = Math.floor(callSeconds / 60);
                const seconds = callSeconds % 60;
                callTimer.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            }, 1000);
        }, 3000);
        
        // Store interval for cleanup
        this.currentCallInterval = callInterval;
    }

    closeModals() {
        const modals = document.querySelectorAll('.modal');
        modals.forEach(modal => {
            modal.classList.remove('active');
        });
        
        // Clean up call timer if exists
        if (this.currentCallInterval) {
            clearInterval(this.currentCallInterval);
            this.currentCallInterval = null;
        }
    }
    
    endCall() {
        // Clean up call timer
        if (this.currentCallInterval) {
            clearInterval(this.currentCallInterval);
            this.currentCallInterval = null;
        }
        
        // Reset call status
        const callStatusText = document.getElementById('call-status-text');
        const statusDot = document.querySelector('.status-dot');
        
        if (callStatusText) callStatusText.textContent = 'Call Ended';
        if (statusDot) statusDot.style.background = '#ff3b30';
        
        // Add haptic feedback
        addHapticFeedback('light');
        
        // Close modal after brief delay
        setTimeout(() => {
            this.closeModals();
        }, 500);
    }

    updateHistoryDisplay() {
        const historyList = document.getElementById('history-list');
        const emptyHistory = document.getElementById('empty-history');
        
        if (!historyList || !emptyHistory) return;
        
        // Clear current display
        historyList.innerHTML = '';
        
        if (this.alertHistory.length === 0) {
            emptyHistory.style.display = 'block';
            historyList.style.display = 'none';
        } else {
            emptyHistory.style.display = 'none';
            historyList.style.display = 'block';
            
            this.alertHistory.forEach((alert, index) => {
                const historyItem = this.createHistoryItem(alert, index);
                historyList.appendChild(historyItem);
            });
        }
    }

    deleteHistoryItem(alertId) {
        // Find and remove the alert from history
        this.alertHistory = this.alertHistory.filter(alert => alert.id !== alertId);
        
        // Update the display
        this.updateHistoryDisplay();
        
        // Add haptic feedback
        addHapticFeedback('light');
        
        console.log(`Deleted alert with ID: ${alertId}`);
    }
    
    clearAllHistory() {
        if (this.alertHistory.length === 0) {
            return;
        }
        
        // Show confirmation dialog
        const confirmed = confirm('Are you sure you want to clear all emergency alert history? This action cannot be undone.');
        
        if (confirmed) {
            // Clear all history
            this.alertHistory = [];
            
            // Update display immediately
            this.updateHistoryDisplay();
            
            // Add haptic feedback
            addHapticFeedback('medium');
            
            console.log('All history cleared successfully');
        }
    }

    createHistoryItem(alert, index) {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        historyItem.innerHTML = `
            <div class="history-item-header">
                <h4>
                    <span>🚨</span>
                    Emergency Alert #${this.alertHistory.length - index}
                </h4>
                <button class="delete-history-btn" onclick="app.deleteHistoryItem(${alert.id})" title="Delete this alert">
                    ✕
                </button>
            </div>
            <div class="history-item-details">
                <p><strong>Status:</strong> <span class="status status--success">${alert.status}</span></p>
                <p><strong>Time:</strong> ${this.formatTimestamp(alert.timestamp)}</p>
                <p><strong>Location:</strong> ${alert.location}
                    <small>${alert.coordinates}<br>${alert.address}<br>${alert.landmark}</small>
                </p>
                <p><strong>Contacts Notified:</strong> ${alert.contacts.join(', ')}</p>
            </div>
        `;
        return historyItem;
    }

    addBuildingInteractions() {
        // Add interactive hover effects and click events for buildings
        const buildings = document.querySelectorAll('.building, .campus-oval, .campus-parking, .campus-garden');
        
        buildings.forEach(building => {
            building.addEventListener('mouseenter', () => {
                const title = building.getAttribute('title');
                if (title) {
                    this.showBuildingTooltip(building, title);
                }
            });
            
            building.addEventListener('mouseleave', () => {
                this.hideBuildingTooltip();
            });
            
            building.addEventListener('click', () => {
                const title = building.getAttribute('title');
                if (title) {
                    console.log(`Selected: ${title}`);
                    addHapticFeedback('light');
                }
            });
        });
    }
    
    showBuildingTooltip(element, text) {
        // Remove existing tooltip
        this.hideBuildingTooltip();
        
        const tooltip = document.createElement('div');
        tooltip.className = 'building-tooltip';
        tooltip.textContent = text;
        tooltip.style.cssText = `
            position: absolute;
            background: var(--color-slate-900);
            color: white;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 10px;
            white-space: nowrap;
            z-index: 20;
            pointer-events: none;
            top: -25px;
            left: 50%;
            transform: translateX(-50%);
            box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        `;
        
        element.style.position = 'relative';
        element.appendChild(tooltip);
    }
    
    hideBuildingTooltip() {
        const tooltips = document.querySelectorAll('.building-tooltip');
        tooltips.forEach(tooltip => tooltip.remove());
    }

    formatTimestamp(date) {
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    }
}

// Global app instance for access from HTML onclick handlers
let app;

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    app = new CLSUEmergencyApp();
});

// Handle back button navigation
window.addEventListener('popstate', (event) => {
    // Prevent default browser back behavior in this demo
    event.preventDefault();
});

// Disable right-click context menu for mobile app feel
document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
});

// Handle touch events for better mobile experience
let touchStartY = 0;
let touchEndY = 0;

document.addEventListener('touchstart', (e) => {
    touchStartY = e.changedTouches[0].screenY;
});

document.addEventListener('touchend', (e) => {
    touchEndY = e.changedTouches[0].screenY;
    handleSwipe();
});

function handleSwipe() {
    const swipeThreshold = 50;
    const swipeDistance = touchStartY - touchEndY;
    
    if (Math.abs(swipeDistance) > swipeThreshold) {
        // Swipe up - could trigger additional functionality
        if (swipeDistance > 0) {
            // Swiped up
        }
        // Swipe down - could trigger additional functionality
        else {
            // Swiped down
        }
    }
}

// Add vibration feedback for supported devices
function addHapticFeedback(type = 'light') {
    if ('vibrate' in navigator) {
        switch (type) {
            case 'light':
                navigator.vibrate(10);
                break;
            case 'medium':
                navigator.vibrate(50);
                break;
            case 'strong':
                navigator.vibrate([100, 50, 100]);
                break;
            case 'emergency':
                navigator.vibrate([200, 100, 200, 100, 200]);
                break;
        }
    }
}

// Service Worker registration for PWA capabilities (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        // Note: Service worker registration disabled for this demo
        // navigator.serviceWorker.register('/sw.js')
        //     .then(registration => console.log('SW registered'))
        //     .catch(error => console.log('SW registration failed'));
    });
}

// Add keyboard navigation support
document.addEventListener('keydown', (e) => {
    // ESC key closes modals
    if (e.key === 'Escape') {
        const activeModal = document.querySelector('.modal.active');
        if (activeModal) {
            activeModal.classList.remove('active');
        }
    }
    
    // Enter key activates focused elements
    if (e.key === 'Enter' && document.activeElement) {
        const focusedElement = document.activeElement;
        if (focusedElement.matches('.nav-item, .btn, .contact-call-btn')) {
            focusedElement.click();
        }
    }
});

// Add focus management for accessibility
function manageFocus() {
    const focusableElements = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const modals = document.querySelectorAll('.modal');
    
    modals.forEach(modal => {
        const focusableContent = modal.querySelectorAll(focusableElements);
        const firstFocusableElement = focusableContent[0];
        const lastFocusableElement = focusableContent[focusableContent.length - 1];
        
        modal.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                if (e.shiftKey) {
                    if (document.activeElement === firstFocusableElement) {
                        lastFocusableElement.focus();
                        e.preventDefault();
                    }
                } else {
                    if (document.activeElement === lastFocusableElement) {
                        firstFocusableElement.focus();
                        e.preventDefault();
                    }
                }
            }
        });
    });
}

