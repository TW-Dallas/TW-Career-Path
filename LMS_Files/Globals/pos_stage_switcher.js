/**
 * POS Simulator Stage Switcher & Cloud Persistence (Module 4)
 * Standardized across all 5 stages (Stage 0 - Stage 4).
 * Handles:
 *  - Cloudflare D1 Edge Checkpointing (stage & step resilience against reloads, crashes, or glitches)
 *  - Executive / Admin / DO / Trainer Navigation ([ ◀ Prev ] [ Step X/Y ] [ Next ▶ ], Stage Switcher, Direct Jump)
 *  - Domino's Brand Condensed Typography & Symmetrical Crust Styling
 */
(function () {
    const stages = [
        { file: 'POS_Simulator_Stage_0.html', label: 'Stage 0 (Tutorial)', index: 0 },
        { file: 'POS_Simulator_Stage_1.html', label: 'Stage 1 (Basic Order)', index: 1 },
        { file: 'POS_Simulator_Stage_2.html', label: 'Stage 2 (Advanced)', index: 2 },
        { file: 'POS_Simulator_Stage_3.html', label: 'Stage 3 (Phone Orders)', index: 3 },
        { file: 'POS_Simulator_Stage_4.html', label: 'Stage 4 (Evaluation)', index: 4 }
    ];

    const pathLower = window.location.pathname.toLowerCase();
    const activeStage = stages.find(st => {
        const baseName = st.file.toLowerCase().replace('.html', '');
        return pathLower.includes(baseName) || pathLower.includes('stage_' + st.index);
    }) || stages[0];

    function isUserAdminOrExec() {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('admin') === 'true' || urlParams.get('preview') === 'true') return true;
        if (localStorage.getItem('tw_admin_mode') === 'true') return true;
        const authLevel = (localStorage.getItem('tw_auth_level') || '').toLowerCase();
        if (authLevel.includes('admin') || authLevel.includes('exec') || authLevel.includes('do') || authLevel.includes('trainer')) return true;
        return false;
    }

    // =========================================================================
    // SECTION 1: CLOUDFLARE D1 PROGRESSION & STEP RESILIENCE
    // =========================================================================
    let syncTimeout = null;
    function syncPosProgressToD1(stageIdx, stepIdx, immediate = false) {
        if (window.__posSimulationCompleted || (stageIdx === 4 && localStorage.getItem('mod4_complete') === 'true')) {
            if (syncTimeout) clearTimeout(syncTimeout);
            return;
        }
        const id = localStorage.getItem('tw_id');
        const market = localStorage.getItem('tw_market') || 'Dallas';
        if (!id || id === 'guest' || isUserAdminOrExec()) {
            // Keep local state for testing without polluting trainee database
            try {
                localStorage.setItem('mod4_saved_stage', String(stageIdx));
                localStorage.setItem('mod4_stage' + stageIdx + '_step', String(stepIdx));
            } catch (_) {}
            return;
        }

        // 1. Update immediate local storage cache
        try {
            localStorage.setItem('mod4_saved_stage', String(stageIdx));
            localStorage.setItem('mod4_stage' + stageIdx + '_step_' + id, String(stepIdx));
            localStorage.setItem('mod4_stage' + stageIdx + '_step', String(stepIdx));
            localStorage.setItem('mod4_saved_step', String(stepIdx));
        } catch (_) {}

        // 2. Dispatch atomic checkpoint to Cloudflare D1
        const doSync = () => {
            const payload = {
                action: 'update',
                id: id,
                market: market,
                module: 'Day 1 Mod 4',
                status: 'In Progress',
                answers: {
                    currentStage: stageIdx,
                    currentStep: stepIdx,
                    savedAt: Date.now()
                }
            };

            fetch('/api/lms', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                keepalive: true
            }).catch(() => {
                // Secondary fallback via query params
                try {
                    const answersStr = encodeURIComponent(JSON.stringify(payload.answers));
                    const fallbackUrl = `/api/wow-way-training?action=update&market=${encodeURIComponent(market)}&id=${encodeURIComponent(id)}&module=${encodeURIComponent('Day 1 Mod 4')}&status=In%20Progress&answers=${answersStr}`;
                    fetch(fallbackUrl, { method: 'GET', credentials: 'omit', keepalive: true }).catch(() => {});
                } catch (_) {}
            });
        };

        if (immediate) {
            if (syncTimeout) clearTimeout(syncTimeout);
            doSync();
        } else {
            if (syncTimeout) clearTimeout(syncTimeout);
            syncTimeout = setTimeout(doSync, 600);
        }
    }

    // Expose sync helper globally
    window.syncPosProgressToD1 = syncPosProgressToD1;

    function showCloudResumeBanner(cloudStep) {
        if (document.getElementById('pos-cloud-resume-banner')) return;
        const banner = document.createElement('div');
        banner.id = 'pos-cloud-resume-banner';
        banner.style.cssText = 'position: fixed; top: 12px; left: 50%; transform: translateX(-50%); z-index: 99999; display: flex; align-items: center; gap: 10px; background: rgba(0, 92, 145, 0.96); border: 2px solid var(--crust-med); border-radius: 9999px; padding: 6px 16px; box-shadow: 0 8px 24px rgba(0,0,0,0.3); font-family: "Subhead1", sans-serif; font-size: 0.88rem; color: #ffffff; letter-spacing: 0.4px; animation: slideDown 0.3s ease;';

        banner.innerHTML = `
            <span>📍 Saved cloud progress found: <strong>Step ${cloudStep + 1}</strong></span>
            <button type="button" id="pos-banner-resume-btn" style="background: var(--brand-red); color: #ffffff; border: 1px solid rgba(255,255,255,0.4); border-radius: 9999px; padding: 4px 12px; font-family: 'Subhead1', sans-serif; font-size: 0.8rem; cursor: pointer; text-transform: uppercase; letter-spacing: 0.5px;">Resume</button>
            <button type="button" id="pos-banner-dismiss-btn" style="background: transparent; color: var(--crust-med); border: none; font-size: 1rem; cursor: pointer; line-height: 1; padding: 0 4px;" title="Dismiss">&times;</button>
        `;

        document.body.appendChild(banner);

        const resumeBtn = banner.querySelector('#pos-banner-resume-btn');
        const dismissBtn = banner.querySelector('#pos-banner-dismiss-btn');

        resumeBtn.onclick = function () {
            if (typeof window.loadStep === 'function') {
                window.loadStep(cloudStep);
            }
            banner.remove();
        };

        dismissBtn.onclick = function () {
            banner.remove();
        };

        // Auto-dismiss after 10 seconds if not clicked
        setTimeout(() => {
            if (banner.parentNode) banner.remove();
        }, 10000);
    }

    function checkCloudProgressRecovery() {
        const id = localStorage.getItem('tw_id');
        if (!id || id === 'guest' || isUserAdminOrExec()) return;

        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('step') !== null) return; // Explicit URL jump already provided

        fetch(`/api/lms?action=getProgress&id=${encodeURIComponent(id)}&module=${encodeURIComponent('Day 1 Mod 4')}`)
            .then(res => res.json())
            .then(data => {
                if (data && data.success && data.sessionState) {
                    const cloudStage = data.sessionState.currentStage;
                    const cloudStep = data.sessionState.currentStep;
                    if (cloudStage === activeStage.index && typeof cloudStep === 'number' && cloudStep > 0) {
                        if (typeof window.currentStep !== 'undefined' && window.currentStep === 0) {
                            showCloudResumeBanner(cloudStep);
                        }
                    }
                }
            })
            .catch(() => {});
    }

    // Flush pending checkpoint on page leave
    window.addEventListener('beforeunload', () => {
        if (window.__posSimulationCompleted) return;
        if (activeStage.index === 4 && localStorage.getItem('mod4_complete') === 'true') return;
        const totalSteps = (typeof window.sequence !== 'undefined' && Array.isArray(window.sequence)) ? window.sequence.length : 83;
        if (activeStage.index === 4 && typeof window.currentStep === 'number' && window.currentStep >= totalSteps - 1) return;
        if (typeof window.currentStep !== 'undefined') {
            syncPosProgressToD1(activeStage.index, window.currentStep, true);
        }
    });

    // =========================================================================
    // SECTION 2: EXEC / ADMIN STEP SCRUBBER & STAGE SWITCHER
    // =========================================================================
    function initExecNavControls() {
        if (!isUserAdminOrExec()) return;

        const headerActions = document.querySelector('.header-actions');
        if (!headerActions) return;

        // Clean up any legacy or duplicate controls
        headerActions.querySelectorAll('.exec-step-nav-group, .exec-stage-dropdown, select').forEach(el => el.remove());

        // --- 1. EXEC STEP CONTROLS ([ ◀ Prev ] [ Step X ] [ Next ▶ ]) ---
        const stepNavGroup = document.createElement('div');
        stepNavGroup.className = 'exec-step-nav-group';
        stepNavGroup.style.cssText = 'display: inline-flex; align-items: center; gap: 4px; background: rgba(0, 92, 145, 0.7); border: 1.5px solid rgba(254, 250, 246, 0.35); border-radius: 9999px; padding: 3px 6px; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);';

        function getPosStepIndex() {
            if (typeof window.currentStep === 'number' && !isNaN(window.currentStep)) {
                return window.currentStep;
            }
            const counterEl = document.getElementById('pos-step-counter');
            if (counterEl) {
                const match = counterEl.textContent.match(/STEP\s+(\d+)/i);
                if (match) return parseInt(match[1], 10) - 1;
            }
            return 0;
        }

        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'exec-step-nav-btn';
        prevBtn.title = 'Previous Step (Shift + Left Arrow)';
        prevBtn.style.cssText = 'background: rgba(254, 250, 246, 0.15); border: 1px solid rgba(254, 250, 246, 0.5); color: #ffffff; border-radius: 50%; width: 26px; height: 26px; display: inline-flex; align-items: center; justify-content: center; font-size: 0.78rem; cursor: pointer; padding: 0; line-height: 1; transition: all 0.15s ease;';
        prevBtn.innerHTML = '&#9664;';
        prevBtn.onmouseover = function () { this.style.background = 'var(--brand-red)'; };
        prevBtn.onmouseout = function () { this.style.background = 'rgba(254, 250, 246, 0.15)'; };
        prevBtn.onclick = function (e) {
            e.stopPropagation();
            const cur = getPosStepIndex();
            if (cur > 0 && typeof window.loadStep === 'function') {
                window.currentStep = cur - 1;
                window.loadStep(cur - 1);
            } else if (typeof window.goBack === 'function') {
                window.goBack();
            }
            updateExecStepBadge();
        };

        const stepBadge = document.createElement('span');
        stepBadge.id = 'exec-live-step-badge';
        stepBadge.style.cssText = 'font-family: "Subhead1", "OneDotCd-Bold", sans-serif; font-size: 0.82rem; color: var(--crust-base); letter-spacing: 0.5px; padding: 0 6px; text-transform: uppercase; white-space: nowrap; user-select: none;';
        stepBadge.textContent = 'STEP';

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'exec-step-nav-btn';
        nextBtn.title = 'Next Step (Shift + Right Arrow)';
        nextBtn.style.cssText = 'background: rgba(254, 250, 246, 0.15); border: 1px solid rgba(254, 250, 246, 0.5); color: #ffffff; border-radius: 50%; width: 26px; height: 26px; display: inline-flex; align-items: center; justify-content: center; font-size: 0.78rem; cursor: pointer; padding: 0; line-height: 1; transition: all 0.15s ease;';
        nextBtn.innerHTML = '&#9654;';
        nextBtn.onmouseover = function () { this.style.background = 'var(--brand-blue)'; };
        nextBtn.onmouseout = function () { this.style.background = 'rgba(254, 250, 246, 0.15)'; };
        nextBtn.onclick = function (e) {
            e.stopPropagation();
            const cur = getPosStepIndex();
            const total = (typeof window.sequence !== 'undefined' && Array.isArray(window.sequence)) ? window.sequence.length : 999;
            if (cur < total - 1 && typeof window.loadStep === 'function') {
                window.currentStep = cur + 1;
                window.loadStep(cur + 1);
            }
            updateExecStepBadge();
        };

        function updateExecStepBadge() {
            setTimeout(() => {
                const cur = getPosStepIndex();
                const total = (typeof window.sequence !== 'undefined' && Array.isArray(window.sequence)) ? window.sequence.length : '';
                stepBadge.textContent = total ? `${cur + 1}/${total}` : `Step ${cur + 1}`;
            }, 50);
        }
        window.__updateExecStepBadge = updateExecStepBadge;

        stepNavGroup.appendChild(prevBtn);
        stepNavGroup.appendChild(stepBadge);
        stepNavGroup.appendChild(nextBtn);

        // --- 2. EXEC STAGE DROPDOWN ---
        const dropdown = document.createElement('div');
        dropdown.className = 'exec-stage-dropdown';
        dropdown.style.cssText = 'position: relative; display: inline-block;';

        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'exec-stage-trigger';
        trigger.setAttribute('aria-haspopup', 'true');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.style.cssText = 'background: rgba(0, 92, 145, 0.9); border: 1.5px solid rgba(254, 250, 246, 0.4); color: var(--crust-base); border-radius: 9999px; padding: 6px 14px; font-family: "Subhead1", "OneDotCd-Bold", sans-serif; font-size: 0.88rem; letter-spacing: 0.5px; text-transform: uppercase; cursor: pointer; display: flex; align-items: center; gap: 8px; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15); transition: all 0.2s ease;';

        trigger.innerHTML = `<span>👑 ${activeStage.label}</span>
            <svg id="stage-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="transition: transform 0.2s ease;">
                <polyline points="6 9 12 15 18 9"></polyline>
            </svg>`;

        const menu = document.createElement('div');
        menu.className = 'exec-stage-menu';
        menu.style.cssText = 'display: none; position: absolute; top: calc(100% + 6px); right: 0; min-width: 260px; background: var(--dark-blue); border: 1.5px solid var(--crust-med); border-radius: 14px; box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35); padding: 8px; z-index: 1000; box-sizing: border-box;';

        stages.forEach(st => {
            const isCurrent = activeStage.index === st.index;
            const item = document.createElement('a');
            item.href = st.file + '?step=0';
            item.className = 'exec-stage-item';
            item.style.cssText = `display: flex; align-items: center; justify-content: space-between; padding: 9px 12px; border-radius: 10px; color: var(--crust-base); text-decoration: none; font-family: 'Subhead1', 'OneDotCd-Bold', sans-serif; font-size: 0.88rem; letter-spacing: 0.4px; margin-bottom: 2px; cursor: pointer; transition: all 0.15s ease; ${isCurrent ? 'background: rgba(0, 144, 226, 0.3); border: 1px solid rgba(0, 144, 226, 0.5);' : 'border: 1px solid transparent;'}`;
            item.innerHTML = `<span>👑 ${st.label}</span>${isCurrent ? '<span style="color: var(--brand-blue); font-size: 0.9rem;">✓</span>' : ''}`;

            item.onmouseover = function () {
                this.style.background = 'var(--brand-blue)';
                this.style.color = '#ffffff';
            };
            item.onmouseout = function () {
                this.style.background = isCurrent ? 'rgba(0, 144, 226, 0.3)' : 'transparent';
                this.style.color = 'var(--crust-base)';
            };

            item.onclick = function (e) {
                e.preventDefault();
                e.stopPropagation();
                const id = localStorage.getItem('tw_id') || 'guest';
                try {
                    localStorage.setItem('mod4_saved_stage', String(st.index));
                    localStorage.setItem('mod4_stage' + st.index + '_step_' + id, '0');
                    localStorage.setItem('mod4_stage' + st.index + '_step', '0');
                    localStorage.setItem('mod4_saved_step', '0');
                    sessionStorage.setItem('mod4_active_stage', String(st.index));
                } catch (_) {}
                
                const urlParams = new URLSearchParams(window.location.search);
                const isAdmin = isUserAdminOrExec();
                let query = '?step=0';
                if (isAdmin) query += '&admin=true';
                
                const basePath = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);
                window.location.href = (basePath || '') + st.file + query;
            };

            menu.appendChild(item);
        });

        // --- 3. DIRECT STEP JUMPER DRAWER ---
        const jumperDivider = document.createElement('div');
        jumperDivider.style.cssText = 'height: 1px; background: rgba(254, 250, 246, 0.2); margin: 8px 4px 6px 4px;';
        menu.appendChild(jumperDivider);

        const jumperRow = document.createElement('div');
        jumperRow.style.cssText = 'display: flex; align-items: center; justify-content: space-between; padding: 4px 6px; gap: 6px;';
        jumperRow.innerHTML = `
            <span style="font-family: 'Subhead2', sans-serif; font-size: 0.78rem; color: var(--crust-med); text-transform: uppercase; letter-spacing: 0.5px;">Jump to Step:</span>
            <div style="display: flex; align-items: center; gap: 4px;">
                <input type="number" id="exec-jump-step-input" min="1" max="150" placeholder="#" style="width: 52px; height: 26px; border-radius: 6px; border: 1px solid var(--crust-med); background: var(--crust-base); color: var(--crust-burnt); text-align: center; font-family: 'Subhead1', sans-serif; font-size: 0.85rem; padding: 0 4px; box-sizing: border-box;">
                <button type="button" id="exec-jump-step-btn" style="background: var(--brand-red); color: #ffffff; border: none; border-radius: 6px; height: 26px; padding: 0 10px; font-family: 'Subhead1', sans-serif; font-size: 0.8rem; text-transform: uppercase; cursor: pointer; letter-spacing: 0.4px;">GO</button>
            </div>
        `;

        const jumpBtn = jumperRow.querySelector('#exec-jump-step-btn');
        const jumpInput = jumperRow.querySelector('#exec-jump-step-input');

        function executeJump() {
            const val = parseInt(jumpInput.value, 10);
            if (!isNaN(val) && val >= 1) {
                const targetIdx = val - 1;
                if (typeof window.loadStep === 'function') {
                    window.loadStep(targetIdx);
                    updateExecStepBadge();
                    toggleMenu(false);
                } else {
                    const url = new URL(window.location.href);
                    url.searchParams.set('step', String(targetIdx));
                    window.location.href = url.toString();
                }
            }
        }

        jumpBtn.onclick = function (e) {
            e.stopPropagation();
            executeJump();
        };

        jumpInput.onkeydown = function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                executeJump();
            }
        };

        menu.appendChild(jumperRow);

        function toggleMenu(show) {
            const isVisible = typeof show === 'boolean' ? show : (menu.style.display !== 'block');
            menu.style.display = isVisible ? 'block' : 'none';
            trigger.setAttribute('aria-expanded', isVisible ? 'true' : 'false');
            const chevron = trigger.querySelector('#stage-chevron');
            if (chevron) chevron.style.transform = isVisible ? 'rotate(180deg)' : 'rotate(0deg)';
            if (isVisible) {
                trigger.style.background = 'var(--dark-blue)';
                trigger.style.borderColor = '#ffffff';
                if (typeof window.currentStep !== 'undefined') {
                    jumpInput.value = window.currentStep + 1;
                }
                setTimeout(() => jumpInput.focus(), 50);
            } else {
                trigger.style.background = 'rgba(0, 92, 145, 0.9)';
                trigger.style.borderColor = 'rgba(254, 250, 246, 0.4)';
            }
        }

        trigger.onclick = function (e) {
            e.stopPropagation();
            toggleMenu();
        };

        document.addEventListener('click', function (e) {
            if (!dropdown.contains(e.target)) toggleMenu(false);
        });

        // Shift + Right (Next), Shift + Left (Prev), Escape (Close menu)
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') toggleMenu(false);
            if (e.shiftKey && e.key === 'ArrowRight') {
                e.preventDefault();
                nextBtn.click();
            } else if (e.shiftKey && e.key === 'ArrowLeft') {
                e.preventDefault();
                prevBtn.click();
            }
        });

        dropdown.appendChild(trigger);
        dropdown.appendChild(menu);

        headerActions.appendChild(stepNavGroup);
        headerActions.appendChild(dropdown);

        updateExecStepBadge();
    }

    // =========================================================================
    // SECTION 3: UNIFIED LOADSTEP HOOK & BOOTSTRAP
    // =========================================================================
    function hookGlobalLoadStep() {
        if (typeof window.loadStep === 'function' && !window.__posStepHooked) {
            const orig = window.loadStep;
            window.__posStepHooked = true;
            window.loadStep = function (stepIdx) {
                window.currentStep = stepIdx;
                orig(stepIdx);
                if (typeof window.__updateExecStepBadge === 'function') {
                    window.__updateExecStepBadge();
                }
                syncPosProgressToD1(activeStage.index, stepIdx);
            };
        }
    }

    function initAll() {
        hookGlobalLoadStep();
        initExecNavControls();
        checkCloudProgressRecovery();

        // Retry hook briefly if stage script initializes after switcher
        setTimeout(hookGlobalLoadStep, 100);
        setTimeout(hookGlobalLoadStep, 400);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAll);
    } else {
        initAll();
    }
})();
