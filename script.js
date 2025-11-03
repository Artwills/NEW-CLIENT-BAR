
        // Check for Firebase variables (required for real-world persistence)
        const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
        const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;
        const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;
        
        // Dynamic loading of Firebase if configuration is available
        let db = null;

        /**
         * Initializes Firebase and authenticates the user.
         */
        async function initFirebase() {
            if (!firebaseConfig) {
                console.warn("Firebase configuration not found. Firestore operations will be skipped.");
                return;
            }

            try {
                // Dynamic import for module support
                const { initializeApp } = await import("https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js");
                const { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } = await import("https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js");
                const { getFirestore, addDoc, collection } = await import("https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js");
                const { setLogLevel } = await import("https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js");
                
                // setLogLevel('debug'); // Uncomment for debugging
                
                const app = initializeApp(firebaseConfig);
                db = getFirestore(app);
                const auth = getAuth(app);

                // Authenticate user
                if (initialAuthToken) {
                    await signInWithCustomToken(auth, initialAuthToken);
                } else {
                    await signInAnonymously(auth);
                }
                
                onAuthStateChanged(auth, (user) => {
                    if (user) {
                        console.log("Firebase Authenticated. User ID:", user.uid);
                    } else {
                        console.log("Firebase Anonymous Sign-in.");
                    }
                });

            } catch (error) {
                console.error("Error initializing Firebase or authentication:", error);
            }
        }
        
        // Initialize Firebase on load
        window.onload = initFirebase;
        
        /**
         * Displays a custom message box instead of using alert().
         * @param {string} elementId - The ID of the message box element (e.g., 'bookingMessage').
         * @param {string} message - The message content.
         * @param {string} type - 'success' or 'error'.
         */
        function showMessage(elementId, message, type) {
            const box = document.getElementById(elementId);
            box.textContent = message;
            box.className = `message-box ${type}`;
            setTimeout(() => {
                box.classList.add('hidden');
            }, 5000);
        }

        /**
         * Handles the Contact Form submission and attempts to save data to Firestore.
         */
        async function handleContact(event) {
            event.preventDefault();
            const form = event.target;
            const data = {
                name: form['c-name'].value,
                email: form['c-email'].value,
                subject: form['c-subject'].value,
                message: form['c-message'].value,
                timestamp: new Date().toISOString()
            };

            const msgBoxId = 'contactMessage';

            if (!db) {
                showMessage(msgBoxId, "Error: Database not initialized. Message failed to send.", 'error');
                return;
            }

            try {
                const userId = getAuth(db).currentUser?.uid || 'anonymous';
                // Firestore path: /artifacts/{appId}/users/{userId}/messages
                const collectionPath = `/artifacts/${appId}/users/${userId}/contact_messages`;
                
                await addDoc(collection(db, collectionPath), data);
                
                showMessage(msgBoxId, "Thank you! Your message has been sent successfully. We will be in touch soon.", 'success');
                form.reset();

            } catch (error) {
                console.error("Error saving contact message:", error);
                showMessage(msgBoxId, "An error occurred while sending your message. Please try again.", 'error');
            }
        }
        
        /**
         * Handles the Booking Form submission and attempts to save data to Firestore.
         */
        async function handleBooking(event) {
            event.preventDefault();
            const form = event.target;
            const data = {
                fullName: form['b-name'].value,
                email: form['b-email'].value,
                checkInDate: form['checkInDate'].value,
                checkOutDate: form['checkOutDate'].value,
                roomType: form['roomType'].value,
                guests: parseInt(form['guests'].value),
                specialRequests: form['b-message'].value,
                timestamp: new Date().toISOString()
            };

            const msgBoxId = 'bookingMessage';

            if (!db) {
                showMessage(msgBoxId, "Error: Database not initialized. Booking request failed.", 'error');
                return;
            }

            try {
                const userId = getAuth(db).currentUser?.uid || 'anonymous';
                // Firestore path: /artifacts/{appId}/users/{userId}/bookings
                const collectionPath = `/artifacts/${appId}/users/${userId}/bookings`;
                
                await addDoc(collection(db, collectionPath), data);
                
                showMessage(msgBoxId, "Success! Your booking request has been received. A representative will confirm details via email.", 'success');
                form.reset();

            } catch (error) {
                console.error("Error saving booking request:", error);
                showMessage(msgBoxId, "An error occurred while processing your booking. Please try again.", 'error');
            }
        }
        
        // --- Navigation and UI Logic ---

        // Sticky Header & Back-to-Top Logic
        window.addEventListener('scroll', function() {
            const header = document.querySelector('.header');
            const backToTop = document.querySelector('.back-to-top');

            if (window.scrollY > 50) {
                header.classList.add('sticky');
            } else {
                header.classList.remove('sticky');
            }
            
            if (window.scrollY > 300) {
                backToTop.classList.add('show');
            } else {
                backToTop.classList.remove('show');
            }
            
            // Intersection Observer check for section fade-in
            checkSectionVisibility();
        });

        // Mobile Menu Toggle
        document.getElementById('hamburger').addEventListener('click', function() {
            document.getElementById('nav-menu').classList.toggle('active');
        });
        
        // Close menu on link click (for mobile)
        document.querySelectorAll('.nav-menu a').forEach(item => {
            item.addEventListener('click', () => {
                document.getElementById('nav-menu').classList.remove('active');
            });
        });
        
        // --- Lightbox Functionality ---
        function openLightbox(imageUrl) {
            const lightbox = document.getElementById('lightbox');
            const lightboxImg = document.getElementById('lightbox-img');
            lightbox.style.display = "block";
            lightboxImg.src = imageUrl;
        }

        function closeLightbox() {
            document.getElementById('lightbox').style.display = "none";
        }

        // --- Section Visibility (Fade-in on scroll) ---
        const sections = document.querySelectorAll('section');
        
        const observerOptions = {
            root: null,
            rootMargin: '0px',
            threshold: 0.1 // Trigger when 10% of the section is visible
        };

        const observer = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    // Stop observing once it's visible
                    observer.unobserve(entry.target); 
                }
            });
        }, observerOptions);

        function checkSectionVisibility() {
            sections.forEach(section => {
                observer.observe(section);
            });
        }
        
        // Initial check
        checkSectionVisibility();

        