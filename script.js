// Počakamo, da se celotna stran naloži
document.addEventListener('DOMContentLoaded', () => {

    // Uporabi centralizirano konfiguracijo
    let supabase = createSupabaseClient();
    if (!supabase) {
        alert('Napaka: Ne morem vzpostaviti povezave z bazo podatkov.');
        return;
    }
    
    // Uporaba Supabase namesto localStorage
    const useLocalStorage = false;

    let ALL_TERMS = [];
    let TERMS = [];
    let swimmers = [];
    let trainers = [];
    let attendance = {};
    let termStatus = {};
    let trainerAttendance = {};
    let swimmerTermAssignments = {}; // Shranjuje dodelitve plavalcev terminom z datumi

    const DAYNAME = ["","Ponedeljek","Torek","Sreda","Četrtek","Petek","Sobota","Nedelja"];
    const DAY_SHORT_NAME = ["", "Pon.", "Tor.", "Sre.", "Čet.", "Pet.", "Sob.", "Ned."];
    const DAY_SHORT_MAP = {
      "ponedeljek": 1, "pon": 1,
      "torek": 2, "tor": 2,
      "sreda": 3, "sre": 3,
      "cetrtek": 4, "cet": 4,
      "petek": 5, "pet": 5,
      "sobota": 6, "sob": 6,
      "nedelja": 7, "ned": 7
    };

    // ===== UI elementi =====
    const elMonthLabel = document.getElementById("monthLabel");
    const elCalendarGrid = document.getElementById("calendarGrid");
    const elPrev = document.getElementById("prevBtn");
    const elNext = document.getElementById("nextBtn");
    const elToday = document.getElementById("todayBtn");
    const elCalendarWrap = document.getElementById("calendarWrap");

    
    // Modal
    const elModal = document.getElementById("eventModal");
    const elModalTitle = document.getElementById("modalTitle");
    const elModalMeta = document.getElementById("modalMeta");
    const elAttendanceTable = document.getElementById("attendanceTable").querySelector("tbody");
    const elMarkAllPresentBtn = document.getElementById("markAllPresentBtn");
    const elTrainerAttendanceTable = document.getElementById("trainerAttendanceTable").querySelector("tbody");
    const elSubstitutionTable = document.getElementById("substitutionTable").querySelector("tbody");
    const elToggleEventBtn = document.getElementById("toggleEventBtn");
    const elCloseModalBtn = document.getElementById("closeModalBtn");
    const elModalSwimmerSelect = document.getElementById("modalSwimmerSelect");
    const elModalSwimmerSearchInput = document.getElementById("modalSwimmerSearchInput");
    const elAddToEventBtn = document.getElementById("addToEventBtn");
    // Modal note
    const elInactiveNote = document.getElementById("inactiveNote");
    const elInactiveNoteText = document.getElementById("inactiveNoteText");
    // Modal za izbiro dneva (mobilna verzija)
    const elDayModal = document.getElementById("dayModal");
    const elDayModalTitle = document.getElementById("dayModalTitle");
    const elDayModalList = document.getElementById("dayModalList");
    const elCloseDayModalBtn = document.getElementById("closeDayModalBtn");
    
    // Modal za opombo
    const elNoteModal = document.getElementById("noteModal");
    const elNoteInput = document.getElementById("noteInput");
    const elCancelNoteBtn = document.getElementById("cancelNoteBtn");
    const elConfirmNoteBtn = document.getElementById("confirmNoteBtn");
    const elCloseNoteModalBtn = document.getElementById("closeNoteModalBtn");
    
    // Elementi za opombe o treningu
    const elNotesInput = document.getElementById("notesInput");
    const elSaveNotesBtn = document.getElementById("saveNotesBtn");


    // ===== Pomožne funkcije =====
    let modalUnassignedSwimmers = [];

    function showToast(message, type = 'info') {
      const el = document.createElement('div');
      el.className = `message message-${type}`;
      el.textContent = message;
      document.body.appendChild(el);
      setTimeout(() => {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 4000);
    }

    function setEventModalLoading(loading) {
      if (!elModal) return;
      const body = elModal.querySelector('.box-body');
      if (!body) return;
      body.classList.toggle('is-loading', !!loading);
    }

    function swimmerDisplayName(s) {
        return `${s.first_name} ${s.last_name}`.trim();
    }

    function swimmerMatchesSearch(s, query) {
        if (!query || !query.trim()) return true;
        const q = query.trim().toLowerCase();
        const full = swimmerDisplayName(s).toLowerCase();
        const reversed = `${s.last_name || ''} ${s.first_name || ''}`.trim().toLowerCase();
        return full.includes(q) || reversed.includes(q);
    }

    /** Ali ima plavalec v sezoni vsaj en termin (za izbor nadomeščanja). */
    function isSwimmerEnrolledInSeason(swimmer, seasonId, date) {
      const swimmerTerms = swimmer.terms || [];
      if (swimmerTerms.length === 0) return false;

      const seasonTermIds = seasonId
        ? ALL_TERMS.filter(t => t.season_id === seasonId).map(t => t.id)
        : ALL_TERMS.map(t => t.id);
      if (seasonTermIds.length === 0) return false;

      const seasonTermSet = new Set(seasonTermIds);
      return swimmerTerms.some(termId => {
        if (!seasonTermSet.has(termId)) return false;
        const key = `${swimmer.id}-${termId}`;
        const assignments = swimmerTermAssignments[key] || [];
        // Brez zapisov o datumu: šteje se, da je prijavljen (kot v adminu)
        if (assignments.length === 0) return true;
        return isSwimmerAssignedToTermOnDate(swimmer.id, termId, date);
      });
    }

    function fillModalSwimmerPicker(unassigned, keepSearch) {
        modalUnassignedSwimmers = unassigned;
        if (!elModalSwimmerSelect) return;

        if (!keepSearch && elModalSwimmerSearchInput) {
            elModalSwimmerSearchInput.value = '';
        }

        const query = elModalSwimmerSearchInput ? elModalSwimmerSearchInput.value : '';
        const filtered = unassigned.filter(s => swimmerMatchesSearch(s, query));

        elModalSwimmerSelect.innerHTML = '';

        if (unassigned.length === 0) {
            const o = document.createElement('option');
            o.textContent = 'Ni plavalcev s prijavo v tej sezoni (ali so že na treningu).';
            o.disabled = true;
            elModalSwimmerSelect.appendChild(o);
            elAddToEventBtn.style.display = 'none';
            elModalSwimmerSelect.style.display = 'none';
            if (elModalSwimmerSearchInput) elModalSwimmerSearchInput.style.display = 'none';
            return;
        }

        if (elModalSwimmerSearchInput) elModalSwimmerSearchInput.style.display = 'block';

        if (filtered.length === 0) {
            const o = document.createElement('option');
            o.textContent = 'Ni ujemajočih plavalcev — poskusite drugače iskati.';
            o.disabled = true;
            elModalSwimmerSelect.appendChild(o);
            elAddToEventBtn.style.display = 'none';
            elModalSwimmerSelect.style.display = 'inline-block';
            return;
        }

        filtered.forEach(s => {
            const o = document.createElement('option');
            o.value = s.id;
            o.textContent = swimmerDisplayName(s);
            elModalSwimmerSelect.appendChild(o);
        });
        elAddToEventBtn.style.display = 'inline-block';
        elModalSwimmerSelect.style.display = 'inline-block';
    }

    if (elModalSwimmerSearchInput) {
        elModalSwimmerSearchInput.addEventListener('input', () => {
            fillModalSwimmerPicker(modalUnassignedSwimmers, true);
        });
        elModalSwimmerSelect?.addEventListener('change', () => {
            const selected = modalUnassignedSwimmers.find(s => s.id === elModalSwimmerSelect.value);
            if (selected && elModalSwimmerSearchInput) {
                elModalSwimmerSearchInput.value = swimmerDisplayName(selected);
            }
        });
    }

    function mkSwimmer(first,last,terms=[]){ return { first_name:first, last_name:last, terms:[...new Set(terms)] }; }
    function iso(d){ 
      // Formatira lokalni datum kot ISO string (YYYY-MM-DD)
      const year = d.getFullYear();
      const month = d.getMonth();
      const day = d.getDate();
      
      const isoString = year + '-' + 
                       String(month + 1).padStart(2, '0') + '-' + 
                       String(day).padStart(2, '0');
      
      return isoString;
    }
    function daysInMonth(y,m){ return new Date(y,m+1,0).getDate(); }
    function isToday(d){ const t=new Date(); return d.getFullYear()==t.getFullYear() && d.getMonth()==t.getMonth() && d.getDate()==t.getDate(); }
    function isPast(d){ const t=new Date(); t.setHours(0,0,0,0); return d.getTime() < t.getTime(); }
    
    // Preveri, ali je trening že potekel (glede na datum IN čas)
    function isTrainingPast(date, startTime) {
        const now = new Date();
        const trainingDate = new Date(date);
        
        // Če je datum v preteklosti, je trening že potekel
        if (trainingDate < new Date(now.getFullYear(), now.getMonth(), now.getDate())) {
            return true;
        }
        
        // Če je danes, preveri čas
        if (isToday(trainingDate)) {
            const [hours, minutes] = startTime.split(':').map(Number);
            const trainingDateTime = new Date(trainingDate);
            trainingDateTime.setHours(hours, minutes, 0, 0);
            return now >= trainingDateTime;
        }
        
        return false;
    }
    function startWeekday(y,m){ let w=new Date(y,m,1).getDay(); return w===0?7:w; } // pon=1

    function parseDate(dateStr) {
      const parts = dateStr.split(/[\s/.]/).filter(Boolean);
      if (parts.length !== 3) return null;
      const [day, month, year] = parts.map(Number);
      const date = new Date(year, month - 1, day);
      if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
        return null;
      }
      return iso(date);
    }

    function formatDate(isoStr) {
      if (!isoStr) return "";
      const [y, m, d] = isoStr.split('-').map(Number);
      return `${String(d).padStart(2, '0')} / ${String(m).padStart(2, '0')} / ${y}`;
    }

    function updateCalendarStatusBanner() {
      const el = document.getElementById('calendarStatusBanner');
      if (!el) return;

      if (ALL_TERMS.length === 0) {
        el.hidden = false;
        el.className = 'calendar-status-banner warn';
        el.textContent = 'Termini se niso naložili. V Supabase poženite SQL/phase1_authenticated_rls.sql (RLS za prijavljene uporabnike).';
        return;
      }

      if (TERMS.length === 0 && trainerAuth?.permissions?.canViewAllTrainings) {
        el.hidden = false;
        el.className = 'calendar-status-banner info';
        el.innerHTML = 'Trenutno prikazujete samo svoje termine, a jih nimate dodeljenih. '
          + '<button type="button" class="btn" id="switchToAllTermsBtn">Prikaži vse termine</button>';
        const btn = document.getElementById('switchToAllTermsBtn');
        if (btn && !btn.dataset.bound) {
          btn.dataset.bound = '1';
          btn.addEventListener('click', () => {
            trainerAuth.setViewMode('all');
            const viewWrap = document.getElementById('viewModeWrap');
            if (viewWrap) {
              viewWrap.querySelectorAll('.view-toggle-btn').forEach(b => {
                b.classList.toggle('active', b.getAttribute('data-view') === 'all');
              });
            }
            applyVisibleTermsFilter();
            refreshCalendarForCurrentMonth();
            updateCalendarStatusBanner();
          });
        }
        return;
      }

      if (TERMS.length === 0) {
        el.hidden = false;
        el.className = 'calendar-status-banner warn';
        el.textContent = 'Nimate dodeljenih terminov. Kontaktirajte administratorja kluba.';
        return;
      }

      el.hidden = true;
      el.textContent = '';
    }

    function applyVisibleTermsFilter() {
      if (typeof trainerAuth !== 'undefined' && trainerAuth.filterTerms) {
        TERMS = trainerAuth.filterTerms(ALL_TERMS);
      } else {
        TERMS = ALL_TERMS.slice();
      }
      termsForDateCache.clear();
    }

    function setupAuthBar() {
      const label = document.getElementById('authUserLabel');
      const badge = document.getElementById('authRoleBadge');
      const viewWrap = document.getElementById('viewModeWrap');
      const adminLink = document.getElementById('adminLink');
      const logoutBtn = document.getElementById('logoutBtn');

      if (!label || !trainerAuth?.currentTrainer) return;

      label.textContent = trainerAuth.getDisplayName() || trainerAuth.currentTrainer.email;
      if (badge) badge.textContent = trainerAuth.permissions?.label || 'Trener';

      if (viewWrap) {
        const canToggle = !!trainerAuth.permissions?.canAccessAdmin
          && !!trainerAuth.permissions?.canViewAllTrainings;
        if (canToggle) {
          viewWrap.hidden = false;
          viewWrap.style.display = '';
          viewWrap.querySelectorAll('.view-toggle-btn').forEach(btn => {
          const mode = btn.getAttribute('data-view');
          btn.classList.toggle('active', mode === (trainerAuth.viewMode || 'all'));
          if (btn.dataset.bound) return;
          btn.dataset.bound = '1';
          btn.addEventListener('click', () => {
            trainerAuth.setViewMode(mode);
            viewWrap.querySelectorAll('.view-toggle-btn').forEach(b => {
              b.classList.toggle('active', b.getAttribute('data-view') === mode);
            });
            applyVisibleTermsFilter();
            refreshCalendarForCurrentMonth();
            updateCalendarStatusBanner();
          });
        });
        } else {
          viewWrap.hidden = true;
          viewWrap.style.display = 'none';
        }
      }

      if (adminLink && trainerAuth.permissions?.canAccessAdmin) {
        adminLink.hidden = false;
      }

      // Sestavljanje treningov: zaenkrat samo za super admina (Uroš).
      const trainingsLink = document.getElementById('trainingsLink');
      if (trainingsLink && trainerAuth.permissions?.canAccessAdmin) {
        trainingsLink.hidden = false;
      }

      if (logoutBtn && !logoutBtn.dataset.bound) {
        logoutBtn.dataset.bound = '1';
        logoutBtn.addEventListener('click', async () => {
          await trainerAuth.logout();
          window.location.href = 'login.html';
        });
      }

      if (typeof setupChangePasswordButton === 'function') {
        setupChangePasswordButton('changePasswordBtn');
      }
    }

    async function requireAuth() {
      if (typeof redirectRecoveryToResetPage === 'function' && redirectRecoveryToResetPage()) {
        return false;
      }
      const ctx = await trainerAuth.restoreSession();
      if (!ctx) {
        const returnPath = window.location.pathname.split('/').pop() || 'index.html';
        window.location.href = `login.html?return=${encodeURIComponent(returnPath)}`;
        return false;
      }
      setupAuthBar();
      supabase = trainerAuth.supabase || supabase;
      return true;
    }
    
    function getTermsForDate(date) {
      const cacheKey = iso(date);
      let cached = termsForDateCache.get(cacheKey);
      if (cached) return cached;
      
      const w = date.getDay() === 0 ? 7 : date.getDay();
      const isoDate = iso(date);
      const result = TERMS.filter(t => isoDate >= t.date_from && isoDate <= t.date_to && t.day == w);
      
      termsForDateCache.set(cacheKey, result);
      return result;
    }
    function termById(id){ return TERMS.find(t=>t.id===id); }

    async function getTrainersForTerm(termId) {
      if (useLocalStorage) {
        // Za localStorage bi potrebovali ločeno tabelo trainer_terms
        return [];
      } else {
        try {
          const { data, error } = await supabase
            .from('trainer_terms')
            .select('trainer_id')
            .eq('term_id', termId);
          
          if (error) {
            console.error('Napaka pri nalaganju trenerjev za termin:', error);
            return [];
          }
          
          const trainerIds = data.map(row => row.trainer_id);
          return trainers.filter(trainer => trainerIds.includes(trainer.id));
        } catch (error) {
          console.error('Napaka pri nalaganju trenerjev za termin:', error);
          return [];
        }
      }
    }

    async function updateTrainerAttendance(date, termId, trainerId, present, note = '') {
      if (useLocalStorage) {
        // Za localStorage bi potrebovali ločeno tabelo trainer_attendance
        return;
      } else {
        try {
          const { error } = await supabase
            .from('trainer_attendance')
            .upsert({ 
              date, 
              term_id: termId, 
              trainer_id: trainerId, 
              present,
              note
            }, { 
              onConflict: ['trainer_id', 'date', 'term_id']
            });
          
          if (error) {
            console.error('Napaka pri posodabljanju prisotnosti trenerja:', error);
            
            // Če je RLS napaka, prikaži uporabniku razumljivo sporočilo
            if (error.code === '42501') {
              showToast('Varnostna napaka RLS pri prisotnosti trenerja. Kontaktirajte administratorja.', 'error');
              console.error('RLS Policy napaka - potrebno nastaviti policy za trainer_attendance tabelo');
            } else {
              showToast('Napaka pri shranjevanju prisotnosti trenerja.', 'error');
            }
            
            // Kljub napaki posodobi lokalno stanje, da se UI pravilno prikaže
            if (!trainerAttendance[date]) trainerAttendance[date] = {};
            if (!trainerAttendance[date][termId]) trainerAttendance[date][termId] = {};
            trainerAttendance[date][termId][trainerId] = { present, note };
            
          } else {
            // Posodobi lokalno stanje
            if (!trainerAttendance[date]) trainerAttendance[date] = {};
            if (!trainerAttendance[date][termId]) trainerAttendance[date][termId] = {};
            trainerAttendance[date][termId][trainerId] = { present, note };
          }
        } catch (error) {
          console.error('Napaka pri posodabljanju prisotnosti trenerja:', error);
          showToast('Nepričakovana napaka pri shranjevanju. Preverite povezavo.', 'error');
        }
      }
    }

    // Funkcija za prikaz prostora za opombe trenerjev
    function showTrainerNotesSection(date, termId, trainerId, trainerName) {
      const trainerNotesSection = document.getElementById('trainerNotesSection');
      const trainerNotesInput = document.getElementById('trainerNotesInput');
      const trainerNotesTextarea = document.getElementById('trainerNotesTextarea');
      
      // Shrani podatke za kasnejšo uporabo
      trainerNotesSection.setAttribute('data-date', date);
      trainerNotesSection.setAttribute('data-term-id', termId);
      trainerNotesSection.setAttribute('data-trainer-id', trainerId);
      
      // Napolni dropdown z vsemi trenerji (razen trenutnega)
      trainerNotesInput.innerHTML = '<option value="">Izberi trenerja...</option>';
      
      // Sortiraj trenerje po priimku (in nato po imenu, če so priimki enaki)
      const sortedTrainers = [...trainers]
        .filter(trainer => trainer.id !== trainerId && !trainer.is_deleted)
        .sort((a, b) => {
          // Najprej sortiraj po priimku
          const lastNameCompare = (a.last_name || '').localeCompare(b.last_name || '', 'sl');
          if (lastNameCompare !== 0) {
            return lastNameCompare;
          }
          // Če so priimki enaki, sortiraj po imenu
          return (a.first_name || '').localeCompare(b.first_name || '', 'sl');
        });
      
      sortedTrainers.forEach(trainer => {
          const option = document.createElement('option');
          option.value = trainer.id;
          option.textContent = `${trainer.first_name} ${trainer.last_name}`;
          trainerNotesInput.appendChild(option);
      });
      
      // Prikaži obstoječo opombo, če je že vnešena
      const existingNote = trainerAttendance[date]?.[termId]?.[trainerId]?.note || '';
      if (existingNote) {
        // Preveri, ali je opomba ID trenerja ali besedilo
        const substituteTrainer = trainers.find(t => t.id === existingNote);
        if (substituteTrainer) {
          // Če je ID trenerja, izberi v dropdown
          trainerNotesInput.value = substituteTrainer.id;
          trainerNotesTextarea.value = '';
        } else {
          // Če je besedilo, prikaži v textarea
          trainerNotesTextarea.value = existingNote;
          trainerNotesInput.value = '';
        }
      } else {
        // Počisti oba polja, če ni obstoječe opombe
        trainerNotesInput.value = '';
        trainerNotesTextarea.value = '';
      }
      
      // Prikaži sekcijo
      trainerNotesSection.style.display = 'block';
      
      // Dodaj event listenerje za medsebojno izključevanje
      trainerNotesInput.addEventListener('change', () => {
        if (trainerNotesInput.value) {
          trainerNotesTextarea.value = '';
        }
      });
      
      trainerNotesTextarea.addEventListener('input', () => {
        if (trainerNotesTextarea.value.trim()) {
          trainerNotesInput.value = '';
        }
      });
    }
    
         // Funkcija za skrivanje prostora za opombe trenerjev
     function hideTrainerNotesSection() {
       const trainerNotesSection = document.getElementById('trainerNotesSection');
       const trainerNotesInput = document.getElementById('trainerNotesInput');
       const trainerNotesTextarea = document.getElementById('trainerNotesTextarea');
       
       trainerNotesSection.style.display = 'none';
       trainerNotesInput.innerHTML = '<option value="">Izberi trenerja...</option>';
       trainerNotesTextarea.value = '';
     }
     
     // Funkcija za osvežitev podatkov v trenutnem modalu
     async function refreshModalData(date, termId) {
       // Shrani trenutne lokalne podatke
       const currentTrainerAttendance = { ...trainerAttendance };
       const currentAttendance = { ...attendance };
       
       await refreshDayData(date);
       
       // Obnovi lokalne podatke, ki so bili posodobljeni v trenutnem modalu
       if (currentTrainerAttendance[iso(date)] && currentTrainerAttendance[iso(date)][termId]) {
         if (!trainerAttendance[iso(date)]) trainerAttendance[iso(date)] = {};
         if (!trainerAttendance[iso(date)][termId]) trainerAttendance[iso(date)][termId] = {};
         Object.assign(trainerAttendance[iso(date)][termId], currentTrainerAttendance[iso(date)][termId]);
       }
       
       if (currentAttendance[iso(date)] && currentAttendance[iso(date)][termId]) {
         if (!attendance[iso(date)]) attendance[iso(date)] = {};
         if (!attendance[iso(date)][termId]) attendance[iso(date)][termId] = {};
         Object.assign(attendance[iso(date)][termId], currentAttendance[iso(date)][termId]);
       }
       
       // Ponovno prikaži trenutni modal z osveženimi podatki
       await openEvent(date, termId);
     }

    // POPRAVEK: Prenovljena in poenostavljena logika barvnega kodiranja
    // Cache za getAttendanceStatus
    let attendanceStatusFunctionCache = new Map();
    
    function getAttendanceStatus(date, termId) {
        const cacheKey = `${iso(date)}-${termId}`;
        let cached = attendanceStatusFunctionCache.get(cacheKey);
        if (cached !== undefined) return cached;
        
        const ymd = iso(date);
        
        // Preverimo, ali so podatki sploh naloženi
        if (!attendance || Object.keys(attendance).length === 0) {
          // Če podatki še niso naloženi, vrnimo 'unfilled' in ne cache-irajmo
          return 'unfilled';
        }
        
        // Vse vnesene prisotnosti za ta datum in termin
        const termAtt = attendance[ymd]?.[termId] || {};
        
        // Vedno uporabimo trenutno dodeljene plavalce (ne glede na to, ali imajo vneseno prisotnost ali ne)
        // To zagotovi, da lahko pravilno določimo partial status (delno izpolnjene treninge)
        // POPRAVEK: Preveri tudi, ali je plavalec bil dodeljen terminu pred ali na ta dan
        let assignedSwimmers;
        let assignedSwimmerIds;
        assignedSwimmers = swimmers.filter(s => {
          if (!s.terms.includes(termId) || s.is_deleted) return false;
          // Preveri, ali je plavalec bil dodeljen terminu pred ali na ta dan
          return isSwimmerAssignedToTermOnDate(s.id, termId, date);
        });
        assignedSwimmerIds = assignedSwimmers.map(s => s.id);
        
        
        // Preštejemo, koliko trenutno dodeljenih plavalcev ima vneseno prisotnost
        // POPRAVEK: Preverimo tudi vrednost statusa, ne samo obstoj ključa
        // Status mora biti boolean (true/false), ne null ali undefined
        const markedAssignedSwimmersCount = assignedSwimmerIds.filter(id => {
            const status = termAtt[id];
            // Preverimo, ali je status veljaven boolean (true ali false)
            // Sprejemamo tudi string "true"/"false", če pride iz baze
            const isValidStatus = status !== null && 
                                  status !== undefined && 
                                  (status === true || status === false || 
                                   status === 'true' || status === 'false' ||
                                   status === 1 || status === 0);
            return isValidStatus;
        }).length;
        const totalAssignedCount = assignedSwimmers.length;

        // Logika določitve statusa
        let result;
        if (totalAssignedCount === 0) {
            // Če ni dodeljenih plavalcev, status ne more biti določen in je lahko "popoln"
            result = 'complete'; 
        } else if (markedAssignedSwimmersCount === 0) {
            result = 'unfilled'; // Ni vnesena nobena prisotnost
        } else if (markedAssignedSwimmersCount === totalAssignedCount) {
            result = 'complete'; // Vsi dodeljeni imajo vneseno prisotnost
        } else {
            result = 'partial'; // Vsaj ena, a ne vsa prisotnost je vnesena
        }
        
        
        attendanceStatusFunctionCache.set(cacheKey, result);
        return result;
    }
    
    function getTermStatus(date, termId){
      const ymd = iso(date);
      const status = termStatus[ymd]?.[termId]?.status || "active";
      const note = termStatus[ymd]?.[termId]?.note || "";
      const notes = termStatus[ymd]?.[termId]?.notes || "";
      return { status, note, notes };
    }
    function isInactive(date, termId){ return getTermStatus(date, termId).status === "inactive"; }

    function setCalendarLoading(loading) {
      if (elCalendarWrap) elCalendarWrap.classList.toggle('is-loading', !!loading);
    }

    function getViewMonthRange() {
      const y = viewDate.getFullYear();
      const m = viewDate.getMonth();
      return {
        start: new Date(y, m, 1),
        end: new Date(y, m + 1, 0)
      };
    }

    function clearRecordDatesInRange(store, start, end) {
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        delete store[iso(d)];
      }
    }

    function countAssignedSwimmers(date, termId) {
      return swimmers.filter(s => {
        if (!s.terms?.includes(termId) || s.is_deleted) return false;
        return isSwimmerAssignedToTermOnDate(s.id, termId, date);
      }).length;
    }

    function isValidAttendanceStatus(status) {
      return status !== null &&
        status !== undefined &&
        (status === true || status === false ||
          status === 'true' || status === 'false' ||
          status === 1 || status === 0);
    }

    function isPresentAttendanceStatus(status) {
      return status === true || status === 'true' || status === 1;
    }

    /** Število dodeljenih / prisotnih / označenih za termin na dan (+ prisotni na nadomeščanju). */
    function getAttendanceCountSummary(date, termId) {
      const ymd = iso(date);
      const termAtt = attendance[ymd]?.[termId] || {};
      const assigned = swimmers.filter(s => {
        if (!s.terms?.includes(termId) || s.is_deleted) return false;
        return isSwimmerAssignedToTermOnDate(s.id, termId, date);
      });
      const assignedIds = new Set(assigned.map(s => s.id));
      let present = 0;
      let marked = 0;
      assigned.forEach(s => {
        const status = termAtt[s.id];
        if (!isValidAttendanceStatus(status)) return;
        marked += 1;
        if (isPresentAttendanceStatus(status)) present += 1;
      });
      // Nadomeščanje: plavalci s prisotnostjo, ki niso redno dodeljeni temu terminu
      let substitutes = 0;
      Object.keys(termAtt).forEach(id => {
        if (!assignedIds.has(id) && isPresentAttendanceStatus(termAtt[id])) substitutes += 1;
      });
      return { assigned: assigned.length, present, marked, substitutes };
    }

    function formatEventSwimmerCountHtml(date, termId, isTrainingFinished) {
      const summary = getAttendanceCountSummary(date, termId);
      const subs = summary.substitutes;
      if (summary.assigned <= 0 && subs <= 0) return '';
      const subsTitle = subs ? ` (od tega ${subs} na nadomeščanju)` : '';
      if (isTrainingFinished && (summary.marked > 0 || subs > 0)) {
        const total = summary.present + subs;
        return `<span class="event-count" title="${total} prisotnih${subsTitle} od ${summary.assigned} dodeljenih">${total}/${summary.assigned}</span>`;
      }
      if (subs > 0) {
        return `<span class="event-count" title="${summary.assigned} plavalcev + ${subs} na nadomeščanju">${summary.assigned}+${subs}</span>`;
      }
      return `<span class="event-count" title="${summary.assigned} plavalcev">${summary.assigned}</span>`;
    }

    async function loadAttendanceForViewMonth() {
      const { start, end } = getViewMonthRange();
      const startIso = iso(start);
      const endIso = iso(end);
      try {
        const { data, error } = await supabase
          .from('attendance')
          .select('date, term_id, swimmer_id, status')
          .gte('date', startIso)
          .lte('date', endIso);
        if (error) {
          console.error('Napaka pri nalaganju prisotnosti (mesec):', error);
          return;
        }
        clearRecordDatesInRange(attendance, start, end);
        (data || []).forEach(row => {
          if (!attendance[row.date]) attendance[row.date] = {};
          if (!attendance[row.date][row.term_id]) attendance[row.date][row.term_id] = {};
          attendance[row.date][row.term_id][row.swimmer_id] = row.status;
        });
      } catch (error) {
        console.error('Napaka pri nalaganju prisotnosti (mesec):', error);
      }
    }

    async function loadTermStatusForViewMonth() {
      const { start, end } = getViewMonthRange();
      const startIso = iso(start);
      const endIso = iso(end);
      try {
        const { data, error } = await supabase
          .from('term_status')
          .select('date, term_id, status, note, notes')
          .gte('date', startIso)
          .lte('date', endIso);
        if (error) {
          console.error('Napaka pri nalaganju statusa terminov (mesec):', error);
          return;
        }
        clearRecordDatesInRange(termStatus, start, end);
        (data || []).forEach(row => {
          if (!termStatus[row.date]) termStatus[row.date] = {};
          termStatus[row.date][row.term_id] = { status: row.status, note: row.note, notes: row.notes };
        });
      } catch (error) {
        console.error('Napaka pri nalaganju statusa terminov (mesec):', error);
      }
    }

    async function loadTrainerAttendanceForViewMonth() {
      const { start, end } = getViewMonthRange();
      const startIso = iso(start);
      const endIso = iso(end);
      try {
        const { data, error } = await supabase
          .from('trainer_attendance')
          .select('date, term_id, trainer_id, present, note')
          .gte('date', startIso)
          .lte('date', endIso);
        if (error) {
          console.error('Napaka pri nalaganju prisotnosti trenerjev (mesec):', error);
          return;
        }
        clearRecordDatesInRange(trainerAttendance, start, end);
        (data || []).forEach(row => {
          if (!trainerAttendance[row.date]) trainerAttendance[row.date] = {};
          if (!trainerAttendance[row.date][row.term_id]) trainerAttendance[row.date][row.term_id] = {};
          trainerAttendance[row.date][row.term_id][row.trainer_id] = {
            present: row.present,
            note: row.note || ''
          };
        });
      } catch (error) {
        console.error('Napaka pri nalaganju prisotnosti trenerjev (mesec):', error);
      }
    }

    // Sestavljeni treningi v mesecu: "datum|termin" -> { joint } (RLS: lastni treningi; super admin vse).
    let composedTrainings = new Map();
    async function loadTrainingsForViewMonth() {
      const { start, end } = getViewMonthRange();
      try {
        const { data, error } = await supabase.from('trainings').select('date, term_id, notes').gte('date', iso(start)).lte('date', iso(end));
        if (error) { console.warn('Treningi za mesec niso na voljo:', error.message); return; }
        const next = new Map();
        (data || []).forEach(t => {
          if (!t.term_id) return;
          const k = t.date + '|' + t.term_id;
          const joint = /^SKUPNI\b/.test(t.notes || '');
          next.set(k, { joint: joint || !!(next.get(k) || {}).joint });
        });
        composedTrainings = next;
      } catch (e) { console.warn('Treningi za mesec niso na voljo:', e); }
    }
    function composedMarkHtml(date, termId) {
      const t = composedTrainings.get(iso(date) + '|' + termId);
      if (!t) return '';
      return t.joint
        ? '<span class="ev-tr joint" title="Skupni trening A+B je sestavljen">★</span>'
        : '<span class="ev-tr" title="Trening je sestavljen">●</span>';
    }

    async function loadMonthDetailData() {
      await Promise.all([
        loadAttendanceForViewMonth(),
        loadTermStatusForViewMonth(),
        loadTrainerAttendanceForViewMonth(),
        loadTrainingsForViewMonth()
      ]);
    }

    async function refreshCalendarForCurrentMonth() {
      setCalendarLoading(true);
      clearCache();
      renderMonth(false);
      await loadMonthDetailData();
      clearCache();
      renderMonth(true);
      setCalendarLoading(false);
    }


    // ===== Pogled meseca =====
    let viewDate = new Date(); viewDate.setDate(1);

    // Cache za optimizacijo
    let termsCache = new Map();
    let termsForDateCache = new Map();
    let attendanceStatusCache = new Map();
    
    // Funkcija za čiščenje cache-ja
    function clearCache() {
      termsCache.clear();
      attendanceStatusCache.clear();
      termsForDateCache.clear();
      attendanceStatusFunctionCache.clear();
    }
    
    // Funkcija za osvežitev cache-ja za določen termin
    function clearAttendanceCacheForTerm(date, termId) {
      const ymd = iso(date);
      const statusCacheKey = `${ymd}-${termId}`;
      attendanceStatusCache.delete(statusCacheKey);
      attendanceStatusFunctionCache.delete(statusCacheKey);
    }
    
    // OPTIMIZACIJA: Funkcija za posodobitev barvnega kodiranja samo za določen dan (brez ponovnega renderiranja)
    function updateDayColor(date, termId) {
      // Osveži cache za ta termin, da se spremembe takoj odražajo
      clearAttendanceCacheForTerm(date, termId);
      
      const ymd = iso(date);
      const dayElements = elCalendarGrid.querySelectorAll('.day');
      
      dayElements.forEach(dayEl => {
        const dayNum = dayEl.querySelector('.num');
        if (!dayNum) return;
        
        const dayValue = parseInt(dayNum.textContent);
        const currentMonth = viewDate.getMonth();
        const currentYear = viewDate.getFullYear();
        const dayDate = new Date(currentYear, currentMonth, dayValue);
        
        if (iso(dayDate) === ymd) {
          // Najdi termine za ta dan
          const todays = getTermsForDate(dayDate);
          todays.forEach(t => {
            if (t.id === termId) {
              // Najdi event element za ta termin
              const eventEl = Array.from(dayEl.querySelectorAll('.event')).find(e => {
                const timeMatch = e.textContent.match(/\d{1,2}:\d{2}/);
                if (!timeMatch) return false;
                return t.start_time.startsWith(timeMatch[0]);
              });
              
              if (eventEl) {
                // Počisti stare razrede
                eventEl.classList.remove('unfilled', 'partial', 'complete');
                
                // Dodaj nov status (samo za pretekle/današnje termine, ki so že potekli)
                const isTrainingFinished = isTrainingPast(dayDate, t.start_time);
                if (isTrainingFinished) {
                  const status = getAttendanceStatus(dayDate, termId);
                  if (status) {
                    eventEl.classList.add(status);
                  }
                }
              }
            }
          });
        }
      });
    }
    
    /** Dnevi v tednu brez terminov v tem mesecu (npr. pet, sob, ned) so ožji stolpci. */
    function setDayColumnWidths(y, m) {
      const used = new Array(7).fill(false);
      for (let d = 1; d <= daysInMonth(y, m); d++) {
        const date = new Date(y, m, d);
        const cached = termsCache.get(`${y}-${m}-${d}`);
        if ((cached || getTermsForDate(date)).length) used[(date.getDay() + 6) % 7] = true;
      }
      const cols = used.map(u => (u ? 'minmax(0,1fr)' : 'minmax(0,.45fr)')).join(' ');
      elCalendarGrid.style.gridTemplateColumns = cols;
      const head = document.querySelector('.calendar-head');
      if (head) head.style.gridTemplateColumns = cols;
    }

    function renderMonth(withStatusColors = true){
      const y=viewDate.getFullYear(), m=viewDate.getMonth();
      elMonthLabel.textContent = new Date(y,m,1).toLocaleDateString("sl-SI", {month:"long",year:"numeric"});
      
      // Ustvari fragment za boljšo performanco
      const fragment = document.createDocumentFragment();
      
      const pad = startWeekday(y,m)-1;
      for(let i=0;i<pad;i++){
        const div=document.createElement("div"); 
        div.className="day disabled"; 
        fragment.appendChild(div);
      }

      const dim = daysInMonth(y,m);
      const isMobile = window.innerWidth <= 768;
      
      for(let d=1; d<=dim; d++){
        const date = new Date(y,m,d);
        const day = document.createElement("div");
        day.className="day"+(isToday(date)?" today":"");
        
        const num = document.createElement("div"); 
        num.className="num"; 
        num.textContent=d; 
        day.appendChild(num);

        // Cache-iranje terminov za dan
        const cacheKey = `${y}-${m}-${d}`;
        let todays = termsCache.get(cacheKey);
        if (!todays) {
          todays = getTermsForDate(date);
          todays.sort((a,b)=> a.start_time.localeCompare(b.start_time));
          termsCache.set(cacheKey, todays);
        }

        todays.forEach(t=>{
          const e = document.createElement("div");
          e.className = "event";

          // Optimizirano barvno kodiranje
          // Preveri, ali je trening že potekel (glede na datum IN čas za današnje treninge)
          const isTrainingFinished = isTrainingPast(date, t.start_time);
          if (withStatusColors && isTrainingFinished) {
            const status = getAttendanceStatus(date, t.id);
            if (status) {
              e.classList.add(status);
            }
          }
          
          if (isInactive(date, t.id)) {
              e.classList.add("disabled");
          }

          const swimmerCountHtml = formatEventSwimmerCountHtml(date, t.id, isTrainingFinished);
          
          e.innerHTML = `<span class="time">${t.start_time.slice(0, 5)}<span class="end-time">–${t.end_time.slice(0, 5)}</span>${composedMarkHtml(date, t.id)}</span>${swimmerCountHtml}`;
          e.title = t.label;
          e.dataset.termId = t.id;
          day.appendChild(e);
        });

        // Event delegation: klik na konkreten termin odpre ta termin; klik na celico z več termini odpre izbirnik
        if (todays.length > 0) {
          day.addEventListener("click", (e) => {
            e.stopPropagation();
            const eventEl = e.target.closest('.event');
            if (eventEl?.dataset?.termId) {
              openEvent(date, eventEl.dataset.termId);
              return;
            }
            if (todays.length === 1) {
              openEvent(date, todays[0].id);
            } else {
              openDayModal(date);
            }
          });
        }
        
        // Mobilni indikator - odstranjen, ker prikazujemo vse termine
        // if (isMobile && todays.length > 3) {
        //   const more = document.createElement("div");
        //   more.className = "more-events-indicator";
        //   more.textContent = `+ ${todays.length - 3} več...`;
        //   day.appendChild(more);
        // }
        
        fragment.appendChild(day);
      }
      
      // Enkratna DOM manipulacija
      elCalendarGrid.innerHTML = "";
      elCalendarGrid.appendChild(fragment);
      setDayColumnWidths(y, m);
    }

    // ===== NOV MODAL: izbira termina na določen dan (za mobilno verzijo) =====
    function openDayModal(date) {
      const todaysTerms = getTermsForDate(date).sort((a,b) => a.start_time.localeCompare(b.start_time));
      elDayModalTitle.textContent = `Termini za ${date.toLocaleDateString("sl-SI", { weekday: 'long', day: 'numeric', month: 'long' })}`;
      elDayModalList.innerHTML = "";

      if (todaysTerms.length === 0) {
        elDayModalList.innerHTML = "<p class='muted' style='text-align: center;'>Na ta dan ni terminov.</p>";
      } else {
        todaysTerms.forEach(t => {
          const e = document.createElement("div");
          e.className = "event";
          
          // NOV POPRAVEK: Enako preverjanje za barvno kodiranje tudi v tem modalnem oknu
          // Preveri, ali je trening že potekel (glede na datum IN čas za današnje treninge)
          const isTrainingFinished = isTrainingPast(date, t.start_time);
          if (isTrainingFinished) {
            // POPRAVEK: Vedno preverimo status za pretekle/današnje termine, tudi če ni vnesene prisotnosti
            // Da bi pretekli termini brez prisotnosti bili rdeči (unfilled)
            const status = getAttendanceStatus(date, t.id);
            e.classList.add(status);
          }

          if (isInactive(date, t.id)) {
              e.classList.add("disabled");
          }

          const swimmerCountHtml = formatEventSwimmerCountHtml(date, t.id, isTrainingFinished);
          e.innerHTML = `<span class="time">${t.start_time.slice(0, 5)}<span class="end-time">–${t.end_time.slice(0, 5)}</span>${composedMarkHtml(date, t.id)}</span>${swimmerCountHtml}`;
          
          e.addEventListener("click", () => {
            closeDayModal();
            openEvent(date, t.id);
          });
          elDayModalList.appendChild(e);
        });
      }
      openModal(elDayModal);
    }

    function closeDayModal() { closeModal(elDayModal); }
    elCloseDayModalBtn.addEventListener("click", closeDayModal);
    elDayModal.addEventListener("click", (e) => { if (e.target === elDayModal) closeDayModal(); });

    // ===== MODAL: odpranje dogodka =====
    let modalCtx = { date:null, termId:null };

    // Nova funkcija za osvežitev podatkov za določen dan
    async function refreshDayData(date) {
      const ymd = iso(date);
      
      const { data: attData, error: attError } = await supabase
        .from('attendance')
        .select('*')
        .eq('date', ymd);
      
      if (attError) { console.error('Napaka pri osveževanju prisotnosti za dan:', attError); return; }
      
      const { data: statusData, error: statusError } = await supabase
        .from('term_status')
        .select('*')
        .eq('date', ymd);

      if (statusError) { console.error('Napaka pri osveževanju statusa termina za dan:', statusError); return; }
      
      // Osveži podatke o prisotnosti trenerjev
      const { data: trainerAttData, error: trainerAttError } = await supabase
        .from('trainer_attendance')
        .select('*')
        .eq('date', ymd);
      
      if (trainerAttError) { 
        console.error('Napaka pri osveževanju prisotnosti trenerjev za dan:', trainerAttError); 
      } else {
        trainerAttendance[ymd] = trainerAttData.reduce((acc, row) => {
          if (!acc[row.term_id]) acc[row.term_id] = {};
          acc[row.term_id][row.trainer_id] = { present: row.present, note: row.note };
          return acc;
        }, {});
      }
      
      // Osveži podatke o prisotnosti - pomembno: uporabimo obstoječe podatke in jih dopolnimo
      if (!attendance[ymd]) attendance[ymd] = {};
      
      // Shranimo vse podatke iz baze - to zagotovi, da imamo najnovejše podatke
      attData.forEach(row => {
        if (!attendance[ymd][row.term_id]) attendance[ymd][row.term_id] = {};
        attendance[ymd][row.term_id][row.swimmer_id] = row.status;
      });
      
      
      // Osveži cache za vse termine tega dneva, da se spremembe takoj odražajo
      if (attData && attData.length > 0) {
        const uniqueTermIds = [...new Set(attData.map(row => row.term_id))];
        uniqueTermIds.forEach(termId => {
          clearAttendanceCacheForTerm(date, termId);
        });
      }

      termStatus[ymd] = statusData.reduce((acc, row) => {
        acc[row.term_id] = { status: row.status, note: row.note, notes: row.notes };
        return acc;
      }, {});
    }


    async function openEvent(date, termId){
      modalCtx = { date:new Date(date), termId };

      if (elToggleEventBtn) {
        elToggleEventBtn.style.display = trainerAuth?.permissions?.canAccessAdmin ? '' : 'none';
      }

      const tPreview = termById(termId) || ALL_TERMS.find(x => x.id === termId);
      elModalTitle.textContent = tPreview?.label || 'Trening';
      elModalMeta.innerHTML = `<span class="chip">Nalaganje …</span>`;
      openModal(elModal);
      setEventModalLoading(true);
      
      try {
      // Osveži podatke za ta dan, da zagotovimo, da imamo najnovejše podatke iz baze
      await refreshDayData(date);
      
      const t = termById(termId) || tPreview;
      if (!t) {
        showToast('Termin ni bil najden.', 'error');
        closeModal(elModal);
        return;
      }
      elModalTitle.textContent = `${t.label}`;
      elModalMeta.innerHTML = `
        <span class="chip">${formatDate(iso(date))}</span>
        <span class="chip">${DAYNAME[t.day]}</span>
        <span class="chip">${countAssignedSwimmers(date, termId)} plavalcev</span>
      `;
      
      const ymd = iso(date);
      
      // Asinhrono pridobivanje prisotnosti za ta termin na ta dan
      const { data, error } = await supabase
        .from('attendance')
        .select('swimmer_id, status')
        .eq('date', ymd)
        .eq('term_id', termId);
      
      if (error) {
          console.error('Napaka pri nalaganju prisotnosti:', error);
          showToast('Napaka pri nalaganju prisotnosti.', 'error');
          return;
      }
      
      const termAtt = data.reduce((acc, row) => {
        acc[row.swimmer_id] = row.status;
        return acc;
      }, {});
      
      // POSODOBITEV: Osvežimo lokalne podatke o prisotnosti
      // Pomembno: shranimo vse podatke, ki so prišli iz baze
      if (!attendance[ymd]) attendance[ymd] = {};
      if (!attendance[ymd][termId]) attendance[ymd][termId] = {};
      // Dopolnimo obstoječe podatke z novimi (ne prepišemo celotnega objekta)
      Object.assign(attendance[ymd][termId], termAtt);
      
      
      // Osveži cache za ta termin, da se spremembe takoj odražajo
      clearAttendanceCacheForTerm(date, termId);

      // >>> POPRAVEK: tukaj je težava. Namesto da filtriramo, zgradimo seznam vseh, ki so relevantni.
      // Ločimo plavalce na redno dodeljene in nadomeščanje
      const swimmersWithAttendance = Object.keys(termAtt).map(swimmerId => swimmers.find(s => s.id === swimmerId)).filter(Boolean);
      
      // Redno dodeljeni plavalci (tisti, ki so dodeljeni temu terminu IN so bili dodeljeni pred ali na ta dan)
      const assignedSwimmers = swimmers.filter(s => {
        if (!s.terms.includes(termId) || s.is_deleted) return false;
        // Preveri, ali je plavalec bil dodeljen terminu pred ali na ta dan
        return isSwimmerAssignedToTermOnDate(s.id, termId, date);
      });
      const assignedSwimmerIds = assignedSwimmers.map(s => s.id);
      
      // Plavalci z vneseno prisotnostjo, ki NISO redno dodeljeni temu terminu (nadomeščanje ali odstranjeni iz termina)
      // DODANO: Tudi plavalci z prisotnostjo, ki so izbrisani iz termina, vendar imajo vneseno prisotnost
      const substitutionSwimmers = swimmersWithAttendance.filter(s => !assignedSwimmerIds.includes(s.id));
      
      // Redno dodeljeni plavalci z vneseno prisotnostjo ali brez
      const regularSwimmers = assignedSwimmers.filter(s => termAtt[s.id] !== undefined || !s.is_deleted);
      
      // DODANO: Prikaži tudi plavalce z prisotnostjo, ki so bili odstranjeni iz termina
      // Združimo regularSwimmers in substitutionSwimmers za prikaz vse prisotnosti
      const allSwimmersToShow = [...regularSwimmers, ...substitutionSwimmers.filter(s => termAtt[s.id] !== undefined)];
      
             // Skrij prostor za opombe ob odprtju modala
       hideTrainerNotesSection();
       
       // Prikaži prisotnost trenerjev
       elTrainerAttendanceTable.innerHTML = "";
       const trainersForTerm = await getTrainersForTerm(termId);
      if (trainersForTerm.length === 0) {
        const tr = document.createElement("tr");
        const td = document.createElement("td"); 
        td.colSpan = 2; 
        td.className = "muted"; 
        td.textContent = "Ni dodeljenih trenerjev za ta termin.";
        tr.appendChild(td); 
        elTrainerAttendanceTable.appendChild(tr);
      } else {
        trainersForTerm.forEach(trainer => {
          const tr = document.createElement("tr");
          const td1 = document.createElement("td"); 
          td1.textContent = `${trainer.first_name} ${trainer.last_name}`;
          
          const td2 = document.createElement("td");
          td2.style.display = "flex"; 
          td2.style.gap = "4px";
          td2.style.alignItems = "center";

          const trainerStatus = trainerAttendance[ymd]?.[termId]?.[trainer.id];
          const isPresent = trainerStatus?.present;
          const note = trainerStatus?.note || '';
          
          const btnPresent = document.createElement("button");
          btnPresent.textContent = "Prisoten";
          btnPresent.className = "btn";
          if (isInactive(date, termId)) { btnPresent.disabled = true; }
          
          const btnAbsent = document.createElement("button");
          btnAbsent.textContent = "Odsoten";
          btnAbsent.className = "btn";
          if (isInactive(date, termId)) { btnAbsent.disabled = true; }
          
                     // Pravilno barvno kodiranje za trenerje
// console.log('🔍 DEBUG: Barvno kodiranje trenerja:', trainer.id);
           // Najprej počisti vse barvne razrede
           btnPresent.classList.remove("ok", "warn", "neutral");
           btnAbsent.classList.remove("ok", "warn", "neutral");
           
           if (isPresent === true) { 
             btnPresent.classList.add("ok"); 
             btnAbsent.classList.add("neutral");
           } else if (isPresent === false) { 
             btnPresent.classList.add("neutral"); 
             btnAbsent.classList.add("warn");
           } else {
             btnPresent.classList.add("neutral"); 
             btnAbsent.classList.add("neutral");
           }
          
          btnPresent.addEventListener("click", async () => {
            const newStatus = isPresent === true ? false : true;
            
                         await updateTrainerAttendance(ymd, termId, trainer.id, newStatus);
             // Posodobi lokalne podatke
             if (!trainerAttendance[ymd]) trainerAttendance[ymd] = {};
             if (!trainerAttendance[ymd][termId]) trainerAttendance[ymd][termId] = {};
             trainerAttendance[ymd][termId][trainer.id] = { present: newStatus, note: trainerAttendance[ymd]?.[termId]?.[trainer.id]?.note || '' };
             
             // Skrij prostor za opombe, če je trener sedaj prisoten
             if (newStatus === true) {
               hideTrainerNotesSection();
             }
             
             // Osveži podatke v trenutnem modalu
             await refreshModalData(date, termId);
          });
          
                     btnAbsent.addEventListener("click", async () => {
             if (isPresent === false) {
              // Če je trener že odsoten in nima nadomestnega trenerja, prikaži prostor za opombe
              if (!note || !note.trim()) {
               showTrainerNotesSection(ymd, termId, trainer.id, trainer.first_name + ' ' + trainer.last_name);
              }
             } else {
               // Če je trener prisoten, ga označi kot odsotnega
               await updateTrainerAttendance(ymd, termId, trainer.id, false);
               // Posodobi lokalne podatke
               if (!trainerAttendance[ymd]) trainerAttendance[ymd] = {};
               if (!trainerAttendance[ymd][termId]) trainerAttendance[ymd][termId] = {};
               trainerAttendance[ymd][termId][trainer.id] = { present: false, note: trainerAttendance[ymd]?.[termId]?.[trainer.id]?.note || '' };
               
               // Osveži podatke v trenutnem modalu
               await refreshModalData(date, termId);
             }
           });
          
                     td2.appendChild(btnPresent);
           td2.appendChild(btnAbsent);
           tr.appendChild(td1);
           tr.appendChild(td2);
           elTrainerAttendanceTable.appendChild(tr);
           
          // Če je trener odsoten in ima nadomestnega trenerja, prikaži ga kot drugo vrstico
          if (isPresent === false && note && note.trim()) {
            // Poskusi najti nadomestnega trenerja po imenu iz opombe
            let substituteTrainer = null;
            
            // Preveri, ali je v opombi omenjen trener iz sistema
            // Format: "Nadomešča: Ime Priimek"
            const noteMatch = note.match(/Nadomešča:\s*(.+)/i);
            if (noteMatch) {
              const substituteName = noteMatch[1].trim();
              // Poišči trenerja po imenu in priimku
              substituteTrainer = trainers.find(t => {
                const fullName = `${t.first_name} ${t.last_name}`;
                return fullName === substituteName && !t.is_deleted;
              });
            }
            
            // Če je nadomestni trener najden, ga prikaži kot drugo vrstico z gumbi
            if (substituteTrainer) {
              // Preveri prisotnost nadomestnega trenerja
              const substituteStatus = trainerAttendance[ymd]?.[termId]?.[substituteTrainer.id];
              const substituteIsPresent = substituteStatus?.present;
              
              const substituteTr = document.createElement("tr");
              substituteTr.style.opacity = "0.85";
              
              const substituteTd1 = document.createElement("td");
              substituteTd1.textContent = `  → ${substituteTrainer.first_name} ${substituteTrainer.last_name}`;
              substituteTd1.style.paddingLeft = "30px";
              
              const substituteTd2 = document.createElement("td");
              substituteTd2.style.display = "flex";
              substituteTd2.style.gap = "4px";
              substituteTd2.style.alignItems = "center";
              
              const substituteBtnPresent = document.createElement("button");
              substituteBtnPresent.textContent = "Prisoten";
              substituteBtnPresent.className = "btn";
              if (isInactive(date, termId)) { substituteBtnPresent.disabled = true; }
              
              const substituteBtnAbsent = document.createElement("button");
              substituteBtnAbsent.textContent = "Odsoten";
              substituteBtnAbsent.className = "btn";
              if (isInactive(date, termId)) { substituteBtnAbsent.disabled = true; }
              
              // Barvno kodiranje za nadomestnega trenerja
              substituteBtnPresent.classList.remove("ok", "warn", "neutral");
              substituteBtnAbsent.classList.remove("ok", "warn", "neutral");
              
              if (substituteIsPresent === true) {
                substituteBtnPresent.classList.add("ok");
                substituteBtnAbsent.classList.add("neutral");
              } else if (substituteIsPresent === false) {
                substituteBtnPresent.classList.add("neutral");
                substituteBtnAbsent.classList.add("warn");
              } else {
                substituteBtnPresent.classList.add("neutral");
                substituteBtnAbsent.classList.add("neutral");
              }
              
              // Event listenerji za nadomestnega trenerja
              substituteBtnPresent.addEventListener("click", async () => {
                const newStatus = substituteIsPresent === true ? false : true;
                
                await updateTrainerAttendance(ymd, termId, substituteTrainer.id, newStatus);
                // Posodobi lokalne podatke
                if (!trainerAttendance[ymd]) trainerAttendance[ymd] = {};
                if (!trainerAttendance[ymd][termId]) trainerAttendance[ymd][termId] = {};
                trainerAttendance[ymd][termId][substituteTrainer.id] = { 
                  present: newStatus, 
                  note: trainerAttendance[ymd]?.[termId]?.[substituteTrainer.id]?.note || '' 
                };
                
                // Osveži podatke v trenutnem modalu
                await refreshModalData(date, termId);
              });
              
              substituteBtnAbsent.addEventListener("click", async () => {
                // Vedno izbriši nadomestnega trenerja in omogoči izbiro novega
                // Najdi originalnega trenerja, ki ima tega nadomestnega trenerja v opombi
                const originalTrainer = trainersForTerm.find(t => {
                  const trainerAtt = trainerAttendance[ymd]?.[termId]?.[t.id];
                  if (trainerAtt && trainerAtt.present === false && trainerAtt.note) {
                    const noteMatch = trainerAtt.note.match(/Nadomešča:\s*(.+)/i);
                    if (noteMatch) {
                      const substituteName = noteMatch[1].trim();
                      const fullName = `${substituteTrainer.first_name} ${substituteTrainer.last_name}`;
                      return substituteName === fullName;
                    }
                  }
                  return false;
                });
                
                if (originalTrainer) {
                  // Izbriši nadomestnega trenerja iz opombe originalnega trenerja
                  await updateTrainerAttendance(ymd, termId, originalTrainer.id, false, '');
                  
                  // Posodobi lokalne podatke
                  if (!trainerAttendance[ymd]) trainerAttendance[ymd] = {};
                  if (!trainerAttendance[ymd][termId]) trainerAttendance[ymd][termId] = {};
                  trainerAttendance[ymd][termId][originalTrainer.id] = { 
                    present: false, 
                    note: '' 
                  };
                  
                  // Osveži podatke v trenutnem modalu
                  await refreshModalData(date, termId);
                  
                  // Prikaži okno za izbiro novega nadomestnega trenerja
                  showTrainerNotesSection(ymd, termId, originalTrainer.id, originalTrainer.first_name + ' ' + originalTrainer.last_name);
                } else {
                  // Če originalnega trenerja ne najdemo, prikaži okno za izbiro novega nadomestnega trenerja
                  showTrainerNotesSection(ymd, termId, substituteTrainer.id, substituteTrainer.first_name + ' ' + substituteTrainer.last_name);
                }
              });
              
              substituteTd2.appendChild(substituteBtnPresent);
              substituteTd2.appendChild(substituteBtnAbsent);
              
              substituteTr.appendChild(substituteTd1);
              substituteTr.appendChild(substituteTd2);
              elTrainerAttendanceTable.appendChild(substituteTr);
              
              // Rekurzivno prikaži nadomestnega trenerja nadomestnega trenerja (če obstaja)
              const substituteNote = substituteStatus?.note || '';
              if (substituteIsPresent === false && substituteNote && substituteNote.trim()) {
                const substituteNoteMatch = substituteNote.match(/Nadomešča:\s*(.+)/i);
                if (substituteNoteMatch) {
                  const secondSubstituteName = substituteNoteMatch[1].trim();
                  const secondSubstituteTrainer = trainers.find(t => {
                    const fullName = `${t.first_name} ${t.last_name}`;
                    return fullName === secondSubstituteName && !t.is_deleted;
                  });
                  
                  if (secondSubstituteTrainer) {
                    const secondSubstituteStatus = trainerAttendance[ymd]?.[termId]?.[secondSubstituteTrainer.id];
                    const secondSubstituteIsPresent = secondSubstituteStatus?.present;
                    
                    const secondSubstituteTr = document.createElement("tr");
                    secondSubstituteTr.style.opacity = "0.7";
                    
                    const secondSubstituteTd1 = document.createElement("td");
                    secondSubstituteTd1.textContent = `    → ${secondSubstituteTrainer.first_name} ${secondSubstituteTrainer.last_name}`;
                    secondSubstituteTd1.style.paddingLeft = "50px";
                    
                    const secondSubstituteTd2 = document.createElement("td");
                    secondSubstituteTd2.style.display = "flex";
                    secondSubstituteTd2.style.gap = "4px";
                    secondSubstituteTd2.style.alignItems = "center";
                    
                    const secondSubstituteBtnPresent = document.createElement("button");
                    secondSubstituteBtnPresent.textContent = "Prisoten";
                    secondSubstituteBtnPresent.className = "btn";
                    if (isInactive(date, termId)) { secondSubstituteBtnPresent.disabled = true; }
                    
                    const secondSubstituteBtnAbsent = document.createElement("button");
                    secondSubstituteBtnAbsent.textContent = "Odsoten";
                    secondSubstituteBtnAbsent.className = "btn";
                    if (isInactive(date, termId)) { secondSubstituteBtnAbsent.disabled = true; }
                    
                    secondSubstituteBtnPresent.classList.remove("ok", "warn", "neutral");
                    secondSubstituteBtnAbsent.classList.remove("ok", "warn", "neutral");
                    
                    if (secondSubstituteIsPresent === true) {
                      secondSubstituteBtnPresent.classList.add("ok");
                      secondSubstituteBtnAbsent.classList.add("neutral");
                    } else if (secondSubstituteIsPresent === false) {
                      secondSubstituteBtnPresent.classList.add("neutral");
                      secondSubstituteBtnAbsent.classList.add("warn");
                    } else {
                      secondSubstituteBtnPresent.classList.add("neutral");
                      secondSubstituteBtnAbsent.classList.add("neutral");
                    }
                    
                    secondSubstituteBtnPresent.addEventListener("click", async () => {
                      const newStatus = secondSubstituteIsPresent === true ? false : true;
                      await updateTrainerAttendance(ymd, termId, secondSubstituteTrainer.id, newStatus);
                      if (!trainerAttendance[ymd]) trainerAttendance[ymd] = {};
                      if (!trainerAttendance[ymd][termId]) trainerAttendance[ymd][termId] = {};
                      trainerAttendance[ymd][termId][secondSubstituteTrainer.id] = { 
                        present: newStatus, 
                        note: trainerAttendance[ymd]?.[termId]?.[secondSubstituteTrainer.id]?.note || '' 
                      };
                      await refreshModalData(date, termId);
                    });
                    
                    secondSubstituteBtnAbsent.addEventListener("click", async () => {
                      // Vedno izbriši drugega nadomestnega trenerja in omogoči izbiro novega
                      // Najdi prvega nadomestnega trenerja, ki ima tega drugega nadomestnega trenerja v opombi
                      const firstSubstituteStatus = trainerAttendance[ymd]?.[termId]?.[substituteTrainer.id];
                      if (firstSubstituteStatus && firstSubstituteStatus.present === false && firstSubstituteStatus.note) {
                        const noteMatch = firstSubstituteStatus.note.match(/Nadomešča:\s*(.+)/i);
                        if (noteMatch) {
                          const secondSubstituteName = noteMatch[1].trim();
                          const fullName = `${secondSubstituteTrainer.first_name} ${secondSubstituteTrainer.last_name}`;
                          if (secondSubstituteName === fullName) {
                            // Izbriši drugega nadomestnega trenerja iz opombe prvega nadomestnega trenerja
                            await updateTrainerAttendance(ymd, termId, substituteTrainer.id, false, '');
                            
                            // Posodobi lokalne podatke
                            if (!trainerAttendance[ymd]) trainerAttendance[ymd] = {};
                            if (!trainerAttendance[ymd][termId]) trainerAttendance[ymd][termId] = {};
                            trainerAttendance[ymd][termId][substituteTrainer.id] = { 
                              present: false, 
                              note: '' 
                            };
                            
                            // Osveži podatke v trenutnem modalu
                            await refreshModalData(date, termId);
                            
                            // Prikaži okno za izbiro novega nadomestnega trenerja
                            showTrainerNotesSection(ymd, termId, substituteTrainer.id, substituteTrainer.first_name + ' ' + substituteTrainer.last_name);
                          } else {
                            // Če se imena ne ujemajo, prikaži okno za izbiro novega nadomestnega trenerja
                            showTrainerNotesSection(ymd, termId, secondSubstituteTrainer.id, secondSubstituteTrainer.first_name + ' ' + secondSubstituteTrainer.last_name);
                          }
                        } else {
                          // Če opomba ni v pravilnem formatu, prikaži okno za izbiro novega nadomestnega trenerja
                          showTrainerNotesSection(ymd, termId, secondSubstituteTrainer.id, secondSubstituteTrainer.first_name + ' ' + secondSubstituteTrainer.last_name);
                        }
                      } else {
                        // Če prvega nadomestnega trenerja ne najdemo, prikaži okno za izbiro novega nadomestnega trenerja
                        showTrainerNotesSection(ymd, termId, secondSubstituteTrainer.id, secondSubstituteTrainer.first_name + ' ' + secondSubstituteTrainer.last_name);
                      }
                    });
                    
                    secondSubstituteTd2.appendChild(secondSubstituteBtnPresent);
                    secondSubstituteTd2.appendChild(secondSubstituteBtnAbsent);
                    
                    secondSubstituteTr.appendChild(secondSubstituteTd1);
                    secondSubstituteTr.appendChild(secondSubstituteTd2);
                    elTrainerAttendanceTable.appendChild(secondSubstituteTr);
                  }
                }
              }
            } else {
              // Če ni najden trener iz sistema, prikaži besedilo iz opombe (brez gumbov)
              const substituteTr = document.createElement("tr");
              substituteTr.style.opacity = "0.7";
              substituteTr.style.fontStyle = "italic";
              
              const substituteTd1 = document.createElement("td");
              substituteTd1.textContent = `  → ${note}`;
              substituteTd1.style.paddingLeft = "30px";
              
              const substituteTd2 = document.createElement("td");
              substituteTd2.textContent = "Nadomešča";
              substituteTd2.className = "muted";
              substituteTd2.style.fontSize = "12px";
              
              substituteTr.appendChild(substituteTd1);
              substituteTr.appendChild(substituteTd2);
              elTrainerAttendanceTable.appendChild(substituteTr);
            }
          } else if (isPresent === false && (!note || !note.trim())) {
            // Če je trener odsoten in nima nadomestnega trenerja, prikaži prostor za opombe
             showTrainerNotesSection(ymd, termId, trainer.id, trainer.first_name + ' ' + trainer.last_name);
           }
        });
      }

      // Prikaži redno dodeljene plavalce IN plavalce z prisotnostjo, ki niso več dodeljeni
      elAttendanceTable.innerHTML = "";
      
      // Združimo vse plavalce za prikaz: redno dodeljene in tiste z prisotnostjo (tudi če niso več dodeljeni)
      const allSwimmersWithData = [...assignedSwimmers];
      
      // Dodaj plavalce z prisotnostjo, ki niso več dodeljeni (tudi če so izbrisani iz termina)
      substitutionSwimmers.forEach(s => {
        if (termAtt[s.id] !== undefined && !allSwimmersWithData.find(sw => sw.id === s.id)) {
          allSwimmersWithData.push(s);
        }
      });
      
      if(allSwimmersWithData.length===0){
        const tr=document.createElement("tr");
        const td=document.createElement("td"); td.colSpan=2; td.className="muted"; td.textContent="Ni dodeljenih plavalcev za ta termin.";
        tr.appendChild(td); elAttendanceTable.appendChild(tr);
      } else {
        allSwimmersWithData.sort((a,b)=> (a.last_name+a.first_name).localeCompare(b.last_name+b.first_name)).forEach(s=>{
          const tr=document.createElement("tr");
          const td1=document.createElement("td");
          
          // Preveri, ali je plavalec še vedno dodeljen terminu
          const isCurrentlyAssigned = assignedSwimmerIds.includes(s.id);
          if (!isCurrentlyAssigned && termAtt[s.id] !== undefined) {
            // Če ni več dodeljen, vendar ima prisotnost, prikaži oznako
            td1.innerHTML = `${s.first_name} ${s.last_name} <span class="muted" style="font-size: 11px; font-style: italic;">(odstranjen/nadomeščanje)</span>`;
          } else {
            td1.textContent = `${s.first_name} ${s.last_name}`;
          }
          
          const td2=document.createElement("td");
          td2.style.display = "flex"; td2.style.gap = "4px";
          td2.style.alignItems = "center";

          const status = termAtt[s.id];
          const btnPresent = document.createElement("button");
          btnPresent.textContent = "Prisoten";
          btnPresent.className = "btn";
          if (isInactive(date, termId)) { btnPresent.disabled = true; }
          
                     // Pravilno barvno kodiranje za plavalce
// console.log('🔍 DEBUG: Barvno kodiranje plavalca:', s.id);
// console.log('🔍 DEBUG: Trenutno stanje status:', status);
           
           // Najprej počisti vse barvne razrede
           btnPresent.classList.remove("ok", "warn", "neutral");
           
           if (status === true) { 
             btnPresent.classList.add("ok"); 
// console.log('🔍 DEBUG: Plavalec prisoten - Prisoten: ok (zelen)');
           } else { 
             btnPresent.classList.add("neutral"); 
// console.log('🔍 DEBUG: Plavalec brez statusa - Prisoten: neutral (siv)');
           }
          
          btnPresent.addEventListener("click", async ()=>{
            const newStatus = status === true ? false : true;
            
            // OPTIMIZACIJA: Takoj posodobi lokalne podatke in UI (optimistična posodobitev)
            if (!attendance[ymd]) attendance[ymd] = {};
            if (!attendance[ymd][termId]) attendance[ymd][termId] = {};
            attendance[ymd][termId][s.id] = newStatus;
            
            // Takoj posodobi UI gumbov
            btnPresent.classList.remove("ok", "neutral");
            btnAbsent.classList.remove("warn", "neutral");
            if (newStatus === true) {
                btnPresent.classList.add("ok");
                btnAbsent.classList.add("neutral");
            } else {
                btnPresent.classList.add("neutral");
            }
            
            // Osveži samo barvno kodiranje tega dneva v koledarju (brez ponovnega renderiranja)
            updateDayColor(date, termId);
            
            // V ozadju posodobi bazo (ne čakamo na rezultat za UI)
            supabase
              .from('attendance')
              .upsert({ date: ymd, term_id: termId, swimmer_id: s.id, status: newStatus }, { onConflict: ['date', 'term_id', 'swimmer_id'] })
              .then(({ error }) => {
                if (error) {
                  console.error('Napaka pri posodabljanju prisotnosti:', error);
                  // V primeru napake obnovi UI na prejšnje stanje
                  const oldStatus = status;
                  attendance[ymd][termId][s.id] = oldStatus;
                  btnPresent.classList.remove("ok", "neutral");
                  btnAbsent.classList.remove("warn", "neutral");
                  if (oldStatus === true) {
                    btnPresent.classList.add("ok");
                    btnAbsent.classList.add("neutral");
                  } else if (oldStatus === false) {
                    btnAbsent.classList.add("warn");
                    btnPresent.classList.add("neutral");
                  } else {
                    btnPresent.classList.add("neutral");
                    btnAbsent.classList.add("neutral");
                  }
                  updateDayColor(date, termId);
                }
              });
          });
          
          const btnAbsent = document.createElement("button");
          btnAbsent.textContent = "Odsoten";
          btnAbsent.className = "btn";
          if (isInactive(date, termId)) { btnAbsent.disabled = true; }
          
                     // Pravilno barvno kodiranje za plavalce
           // Najprej počisti vse barvne razrede
           btnAbsent.classList.remove("ok", "warn", "neutral");
           
           if (status === false) { 
             btnAbsent.classList.add("warn"); 
           } else { 
             btnAbsent.classList.add("neutral"); 
           }
          
          btnAbsent.addEventListener("click", async ()=>{
            const newStatus = status === false ? true : false;
            
            // OPTIMIZACIJA: Takoj posodobi lokalne podatke in UI (optimistična posodobitev)
            if (!attendance[ymd]) attendance[ymd] = {};
            if (!attendance[ymd][termId]) attendance[ymd][termId] = {};
            attendance[ymd][termId][s.id] = newStatus;
            
            // Takoj posodobi UI gumbov
            btnPresent.classList.remove("ok", "neutral");
            btnAbsent.classList.remove("warn", "neutral");
            if (newStatus === false) {
                btnAbsent.classList.add("warn");
                btnPresent.classList.add("neutral");
            } else {
                btnAbsent.classList.add("neutral");
            }
            
            // Osveži samo barvno kodiranje tega dneva v koledarju (brez ponovnega renderiranja)
            updateDayColor(date, termId);
            
            // V ozadju posodobi bazo (ne čakamo na rezultat za UI)
            supabase
              .from('attendance')
              .upsert({ date: ymd, term_id: termId, swimmer_id: s.id, status: newStatus }, { onConflict: ['date', 'term_id', 'swimmer_id'] })
              .then(({ error }) => {
                if (error) {
                  console.error('Napaka pri posodabljanju prisotnosti:', error);
                  // V primeru napake obnovi UI na prejšnje stanje
                  const oldStatus = status;
                  attendance[ymd][termId][s.id] = oldStatus;
                  btnPresent.classList.remove("ok", "neutral");
                  btnAbsent.classList.remove("warn", "neutral");
                  if (oldStatus === true) {
                    btnPresent.classList.add("ok");
                    btnAbsent.classList.add("neutral");
                  } else if (oldStatus === false) {
                    btnAbsent.classList.add("warn");
                    btnPresent.classList.add("neutral");
                  } else {
                    btnPresent.classList.add("neutral");
                    btnAbsent.classList.add("neutral");
                  }
                  updateDayColor(date, termId);
                }
              });
          });
          
          const btnRemove = document.createElement("button");
          btnRemove.innerHTML = "✖";
          btnRemove.className = "btn remove-btn";
          if (isInactive(date, termId)) { btnRemove.disabled = true; }
          btnRemove.addEventListener("click", async ()=>{
              const { error } = await supabase
                .from('attendance')
                .delete()
                .eq('date', ymd)
                .eq('term_id', termId)
                .eq('swimmer_id', s.id);
            if (error) { console.error('Napaka pri brisanju prisotnosti:', error); } else {
                // POSODOBITEV LOKALNIH PODATKOV IN PRIKAZ
                await refreshModalData(date, termId);
                renderMonth();
            }
          });
          
          tr.appendChild(td1); tr.appendChild(td2); 
          
          td2.appendChild(btnPresent);
          td2.appendChild(btnAbsent);
          td2.appendChild(btnRemove);
          
          elAttendanceTable.appendChild(tr);
        });
      }

      // Prikaži nadomeščanje
      elSubstitutionTable.innerHTML = "";
      if(substitutionSwimmers.length===0){
        const tr=document.createElement("tr");
        const td=document.createElement("td"); td.colSpan=2; td.className="muted"; td.textContent="Ni nadomeščanja.";
        tr.appendChild(td); elSubstitutionTable.appendChild(tr);
      } else {
        substitutionSwimmers.sort((a,b)=> (a.last_name+a.first_name).localeCompare(b.last_name+b.first_name)).forEach(s=>{
          const tr=document.createElement("tr");
          const td1=document.createElement("td"); td1.textContent = `${s.first_name} ${s.last_name}`;
          
          const td2=document.createElement("td");
          td2.style.display = "flex"; td2.style.gap = "4px";
          td2.style.alignItems = "center";

          const status = termAtt[s.id];
          const btnPresent = document.createElement("button");
          btnPresent.textContent = "Prisoten";
          btnPresent.className = "btn";
          if (isInactive(date, termId)) { btnPresent.disabled = true; }
          // Najprej počisti vse barvne razrede
          btnPresent.classList.remove("ok", "warn", "neutral");
          
          if (status === true) { 
            btnPresent.classList.add("ok"); 
          } else { 
            btnPresent.classList.add("neutral"); 
          }
          btnPresent.addEventListener("click", async ()=>{
            const newStatus = status === true ? false : true;
            
            // OPTIMIZACIJA: Takoj posodobi lokalne podatke in UI (optimistična posodobitev)
            if (!attendance[ymd]) attendance[ymd] = {};
            if (!attendance[ymd][termId]) attendance[ymd][termId] = {};
            attendance[ymd][termId][s.id] = newStatus;
            
            // Takoj posodobi UI gumbov
            btnPresent.classList.remove("ok", "neutral");
            btnAbsent.classList.remove("warn", "neutral");
            if (newStatus === true) {
                btnPresent.classList.add("ok");
                btnAbsent.classList.add("neutral");
            } else {
                btnPresent.classList.add("neutral");
            }
            
            // Osveži samo barvno kodiranje tega dneva v koledarju (brez ponovnega renderiranja)
            updateDayColor(date, termId);
            
            // V ozadju posodobi bazo (ne čakamo na rezultat za UI)
            supabase
              .from('attendance')
              .upsert({ date: ymd, term_id: termId, swimmer_id: s.id, status: newStatus }, { onConflict: ['date', 'term_id', 'swimmer_id'] })
              .then(({ error }) => {
                if (error) {
                  console.error('Napaka pri posodabljanju prisotnosti:', error);
                  // V primeru napake obnovi UI na prejšnje stanje
                  const oldStatus = status;
                  attendance[ymd][termId][s.id] = oldStatus;
                  btnPresent.classList.remove("ok", "neutral");
                  btnAbsent.classList.remove("warn", "neutral");
                  if (oldStatus === true) {
                    btnPresent.classList.add("ok");
                    btnAbsent.classList.add("neutral");
                  } else if (oldStatus === false) {
                    btnAbsent.classList.add("warn");
                    btnPresent.classList.add("neutral");
                  } else {
                    btnPresent.classList.add("neutral");
                    btnAbsent.classList.add("neutral");
                  }
                  updateDayColor(date, termId);
                }
              });
          });
          
          const btnAbsent = document.createElement("button");
          btnAbsent.textContent = "Odsoten";
          btnAbsent.className = "btn";
          if (isInactive(date, termId)) { btnAbsent.disabled = true; }
          // Najprej počisti vse barvne razrede
          btnAbsent.classList.remove("ok", "warn", "neutral");
          
          if (status === false) { 
            btnAbsent.classList.add("warn"); 
          } else { 
            btnAbsent.classList.add("neutral"); 
          }
          btnAbsent.addEventListener("click", async ()=>{
            const newStatus = status === false ? true : false;
            
            // OPTIMIZACIJA: Takoj posodobi lokalne podatke in UI (optimistična posodobitev)
            if (!attendance[ymd]) attendance[ymd] = {};
            if (!attendance[ymd][termId]) attendance[ymd][termId] = {};
            attendance[ymd][termId][s.id] = newStatus;
            
            // Takoj posodobi UI gumbov
            btnPresent.classList.remove("ok", "neutral");
            btnAbsent.classList.remove("warn", "neutral");
            if (newStatus === false) {
                btnAbsent.classList.add("warn");
                btnPresent.classList.add("neutral");
            } else {
                btnAbsent.classList.add("neutral");
            }
            
            // Osveži samo barvno kodiranje tega dneva v koledarju (brez ponovnega renderiranja)
            updateDayColor(date, termId);
            
            // V ozadju posodobi bazo (ne čakamo na rezultat za UI)
            supabase
              .from('attendance')
              .upsert({ date: ymd, term_id: termId, swimmer_id: s.id, status: newStatus }, { onConflict: ['date', 'term_id', 'swimmer_id'] })
              .then(({ error }) => {
                if (error) {
                  console.error('Napaka pri posodabljanju prisotnosti:', error);
                  // V primeru napake obnovi UI na prejšnje stanje
                  const oldStatus = status;
                  attendance[ymd][termId][s.id] = oldStatus;
                  btnPresent.classList.remove("ok", "neutral");
                  btnAbsent.classList.remove("warn", "neutral");
                  if (oldStatus === true) {
                    btnPresent.classList.add("ok");
                    btnAbsent.classList.add("neutral");
                  } else if (oldStatus === false) {
                    btnAbsent.classList.add("warn");
                    btnPresent.classList.add("neutral");
                  } else {
                    btnPresent.classList.add("neutral");
                    btnAbsent.classList.add("neutral");
                  }
                  updateDayColor(date, termId);
                }
              });
          });
          
          const btnRemove = document.createElement("button");
          btnRemove.innerHTML = "✖";
          btnRemove.className = "btn remove-btn";
          if (isInactive(date, termId)) { btnRemove.disabled = true; }
          btnRemove.addEventListener("click", async ()=>{
            // OPTIMIZACIJA: Takoj posodobi lokalne podatke in UI (optimistična posodobitev)
            if (attendance[ymd] && attendance[ymd][termId]) {
              delete attendance[ymd][termId][s.id];
            }
            
            // Takoj posodobi UI gumbov
            btnPresent.classList.remove("ok", "neutral");
            btnAbsent.classList.remove("warn", "neutral");
            btnPresent.classList.add("neutral");
            btnAbsent.classList.add("neutral");
            
            // Osveži samo barvno kodiranje tega dneva v koledarju (brez ponovnega renderiranja)
            updateDayColor(date, termId);
            
            // V ozadju posodobi bazo (ne čakamo na rezultat za UI)
            supabase
              .from('attendance')
              .delete()
              .eq('date', ymd)
              .eq('term_id', termId)
              .eq('swimmer_id', s.id)
              .then(({ error }) => {
                if (error) {
                  console.error('Napaka pri brisanju prisotnosti:', error);
                  // V primeru napake obnovi UI na prejšnje stanje
                  const oldStatus = status;
                  if (!attendance[ymd]) attendance[ymd] = {};
                  if (!attendance[ymd][termId]) attendance[ymd][termId] = {};
                  attendance[ymd][termId][s.id] = oldStatus;
                  btnPresent.classList.remove("ok", "neutral");
                  btnAbsent.classList.remove("warn", "neutral");
                  if (oldStatus === true) {
                    btnPresent.classList.add("ok");
                    btnAbsent.classList.add("neutral");
                  } else if (oldStatus === false) {
                    btnAbsent.classList.add("warn");
                    btnPresent.classList.add("neutral");
                  } else {
                    btnPresent.classList.add("neutral");
                    btnAbsent.classList.add("neutral");
                  }
                  updateDayColor(date, termId);
                }
              });
          });
          
          tr.appendChild(td1); tr.appendChild(td2); 
          
          td2.appendChild(btnPresent);
          td2.appendChild(btnAbsent);
          td2.appendChild(btnRemove);
          
          elSubstitutionTable.appendChild(tr);
        });
      }

      const allSwimmersInEvent = [...regularSwimmers, ...substitutionSwimmers];
      const currentEventSwimmerIds = allSwimmersInEvent.map(s => s.id);
      const seasonId = t?.season_id || null;
      const unassigned = swimmers
        .filter(s => !currentEventSwimmerIds.includes(s.id) && !s.is_deleted)
        .filter(s => isSwimmerEnrolledInSeason(s, seasonId, date))
        .sort((a,b)=> (a.last_name+a.first_name).localeCompare(b.last_name+b.first_name));
      fillModalSwimmerPicker(unassigned);

      if (elMarkAllPresentBtn) {
        elMarkAllPresentBtn.disabled = isInactive(date, termId) || regularSwimmers.length === 0;
        elMarkAllPresentBtn.onclick = async () => {
          if (isInactive(date, termId)) return;
          const targets = regularSwimmers.filter(s => termAtt[s.id] !== true);
          if (targets.length === 0) {
            showToast('Vsi redni plavalci so že označeni kot prisotni.', 'info');
            return;
          }
          if (!confirm(`Označim vse redne plavalce (${targets.length}) kot prisotne?`)) return;

          elMarkAllPresentBtn.disabled = true;
          const rows = targets.map(s => ({
            date: ymd,
            term_id: termId,
            swimmer_id: s.id,
            status: true
          }));

          if (!attendance[ymd]) attendance[ymd] = {};
          if (!attendance[ymd][termId]) attendance[ymd][termId] = {};
          targets.forEach(s => { attendance[ymd][termId][s.id] = true; });

          const { error } = await supabase
            .from('attendance')
            .upsert(rows, { onConflict: ['date', 'term_id', 'swimmer_id'] });

          if (error) {
            console.error('Napaka pri skupinski prisotnosti:', error);
            showToast('Napaka pri označevanju vseh prisotnih.', 'error');
            await refreshDayData(date);
            await openEvent(date, termId);
            return;
          }

          showToast(`Označenih ${targets.length} plavalcev kot prisotnih.`, 'success');
          clearAttendanceCacheForTerm(date, termId);
          await openEvent(date, termId);
          renderMonth();
        };
      }

      const termStatusObj = getTermStatus(date, termId);
      if (termStatusObj.status === "inactive") {
        elToggleEventBtn.textContent = "Aktiviraj trening";
        elInactiveNoteText.textContent = termStatusObj.note;
        elInactiveNote.style.display = "block";
      } else {
        elToggleEventBtn.textContent = "Deaktiviraj trening";
        elInactiveNoteText.textContent = "";
        elInactiveNote.style.display = "none";
      }

      // Sestavljen trening iz podstrani Treningi (samo branje)
      renderComposedTraining(ymd, termId);

      // Nastavitev opomb o treningu
      elNotesInput.value = termStatusObj.notes || "";
      elSaveNotesBtn.textContent = "Shrani trening";
      elSaveNotesBtn.onclick = async () => {
        const notes = elNotesInput.value;
        const { error } = await supabase
          .from('term_status')
          .upsert({ date: ymd, term_id: termId, notes: notes }, { onConflict: ['date', 'term_id'] });
        
        if (error) {
          console.error("Napaka pri shranjevanju zapiska:", error);
          showToast("Napaka pri shranjevanju zapiska.", "error");
        } else {
          await refreshDayData(date);
          showToast("Zapisek shranjen.", "success");
        }
      };
      
      elToggleEventBtn.onclick = async () => {
        const currentStatus = getTermStatus(date, termId).status;
        const currentNote = getTermStatus(date, termId).note;

        if (currentStatus === "active") {
            elNoteInput.value = currentNote;
            openModal(elNoteModal);
        } else {
            const { error } = await supabase
                .from('term_status')
                .upsert({ date: ymd, term_id: termId, status: "active", note: null }, { onConflict: ['date', 'term_id'] });
            if (error) {
                console.error('Napaka pri aktiviranju statusa:', error);
                showToast('Napaka pri aktivaciji.', 'error');
                return;
            }
            await refreshDayData(date);
            await openEvent(date, termId);
            renderMonth();
        }
      };

      } finally {
        setEventModalLoading(false);
      }
    }

    if (elConfirmNoteBtn && !elConfirmNoteBtn.dataset.bound) {
      elConfirmNoteBtn.dataset.bound = '1';
      elConfirmNoteBtn.onclick = async () => {
        const note = elNoteInput.value.trim();
        if (!note) {
          showToast("Vnesite opombo pred potrditvijo.", "warning");
          return;
        }
        
        const ymd = iso(modalCtx.date);
        const termId = modalCtx.termId;

        const { error } = await supabase
          .from('term_status')
          .upsert({ date: ymd, term_id: termId, status: "inactive", note }, { onConflict: ['date', 'term_id'] });
        
        if (error) {
          console.error('Napaka pri posodabljanju statusa:', error);
          showToast('Napaka pri deaktivaciji.', 'error');
          return;
        }

        closeModal(elNoteModal);
        await refreshDayData(modalCtx.date);
        await openEvent(modalCtx.date, modalCtx.termId);
        renderMonth();
      };
    }

    if (elCancelNoteBtn && !elCancelNoteBtn.dataset.bound) {
      elCancelNoteBtn.dataset.bound = '1';
      elCancelNoteBtn.onclick = () => { closeModal(elNoteModal); };
    }

    if (elCloseNoteModalBtn && !elCloseNoteModalBtn.dataset.bound) {
      elCloseNoteModalBtn.dataset.bound = '1';
      elCloseNoteModalBtn.onclick = () => { closeModal(elNoteModal); };
    }

    if (elNoteModal && !elNoteModal.dataset.bound) {
      elNoteModal.dataset.bound = '1';
      elNoteModal.addEventListener("click", (e) => {
        if (e.target === elNoteModal) {
          closeModal(elNoteModal);
        }
      });
    }
    
    const CT_PHASES = {
      razplavanje: 'Razplavanje', ogrevalna: 'Ogrevalna serija', vaje: 'Vaje', vmesno_razplavanje: 'Razplavanje',
      glavna: 'Glavna serija', zakljucek: 'Zaključek', zakljucno_razplavanje: 'Zaključno razplavanje'
    };
    let ctRequest = 0;
    // Na telefonu je trening na dnu dolgega okna: gumb v glavi skoči nanj.
    document.getElementById('jumpTrainingBtn')?.addEventListener('click', () => {
      document.getElementById('modalNotesBlock')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    /** 200 -> "0.2", 1250 -> "1.25", 2000 -> "2.0" (kot v zvezku). */
    const ctKm = (m) => { const t = String(Math.round(m) / 1000); return t.includes('.') ? t : t + '.0'; };

    // ---- »Kaj pomeni?«: razlaga kratic po šifrantu (naloži se šele ob prvem kliku) ----
    const CT_EXPLAIN_PHASES = new Set(['ogrevalna', 'vaje', 'glavna', 'zakljucek']);
    let ctDictPromise = null;
    function loadCtDict() {
      if (ctDictPromise) return ctDictPromise;
      const core = window.TreningiCore ? Promise.resolve() : new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = './treningi-core.js';
        s.onload = resolve;
        s.onerror = () => reject(new Error('Razlage ni mogoče naložiti.'));
        document.head.appendChild(s);
      });
      const codes = supabase.from('training_codes').select('code, meaning, category, aliases, explanation, video_url').eq('active', true);
      ctDictPromise = Promise.all([core, codes]).then(([, r]) => {
        if (r.error) throw r.error;
        return window.TreningiCore.buildDict(r.data || [], true);
      });
      ctDictPromise.catch(() => { ctDictPromise = null; });
      return ctDictPromise;
    }
    async function toggleCtExplain(btn) {
      const box = btn.nextElementSibling;
      const open = box.hidden;
      box.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Skrij razlago' : 'Kaj pomeni?';
      if (!open || box.dataset.ready) return;
      box.textContent = 'Nalagam šifrant …';
      const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      try {
        const dict = await loadCtDict();
        const text = btn.dataset.ctExplain;
        const rows = TreningiCore.explainText(text, dict);
        const unknown = TreningiCore.parseText(text, dict).unknown;
        box.innerHTML = (rows.length ? `<dl>${rows.map(r => `<dt>${esc(r.term)}</dt><dd>${esc(r.meaning)}${r.explanation ? `<span class="ct-explain-note"> · ${esc(r.explanation)}</span>` : ''}${r.video_url && /^https:\/\//.test(r.video_url) ? ` <a href="${esc(r.video_url)}" target="_blank" rel="noopener noreferrer">video</a>` : ''}</dd>`).join('')}</dl>` : '<p>V zapisu ni kratic iz šifranta.</p>') +
          (unknown.length ? `<p class="ct-explain-note">Ni v šifrantu: ${unknown.map(esc).join(', ')}</p>` : '');
        box.dataset.ready = '1';
      } catch (e) {
        console.warn(e);
        box.textContent = 'Razlage trenutno ni mogoče naložiti. Poskusi znova.';
      }
    }

    /** Prikaže treninge, sestavljene na podstrani Treningi, za ta termin in dan (RLS: samo lastni). */
    async function renderComposedTraining(ymd, termId) {
      const box = document.getElementById('composedTrainingBlock');
      if (!box) return;
      const req = ++ctRequest;
      const jump = document.getElementById('jumpTrainingBtn');
      if (jump) jump.hidden = true;
      box.hidden = true;
      box.innerHTML = '';
      const { data, error } = await supabase
        .from('trainings')
        .select('id, date, levels, status, total_meters, estimated_minutes, notes, rating, liked_phases, rating_note, training_items(position, phase, text, meters, level_variants, notes)')
        .eq('date', ymd)
        .eq('term_id', termId);
      if (req !== ctRequest) return;
      if (error) { console.warn('Treningi niso na voljo:', error.message); return; }
      if (!data || !data.length) {
        // Trening še ni sestavljen: hitri predlog (samo tam, kjer je vidna povezava Treningi).
        if (trainerAuth?.permissions?.canAccessAdmin) {
          const q = new URLSearchParams({ datum: ymd, termin: termId, hitro: '1' });
          const a = document.createElement('a');
          a.className = 'btn ct-quick';
          a.href = 'treningi.html?' + q.toString();
          a.textContent = '⚡ Hitro predlagaj trening';
          box.appendChild(a);
          box.hidden = false;
        }
        return;
      }
      const escCt = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const order = (l) => l.includes('C') && !l.includes('A') ? 1 : 0;
      data.sort((a, b) => order(a.levels) - order(b.levels));
      box.innerHTML = data.map(t => {
        const items = (t.training_items || []).slice().sort((a, b) => a.position - b.position);
        let soFar = 0;
        const statusLabel = { osnutek: 'osnutek', potrjen: 'potrjen', izveden: 'izveden' }[t.status] || t.status;
        return `<div class="ct-card">
          <div class="ct-head"><span>Nivo ${escCt(t.levels.join(' + '))}${/^SKUPNI\b/.test(t.notes || '') ? ' · skupni trening' : ''}</span><span class="ct-badge ${escCt(t.status)}">${escCt(statusLabel)}</span></div>
          ${items.map(i => {
            const b = i.level_variants && i.level_variants.B && i.level_variants.B.text;
            soFar += i.meters || 0;
            return `<div class="ct-row ${escCt(i.phase)}"><div><span class="ct-phase">${escCt(CT_PHASES[i.phase] || i.phase)}${/^nova(:|\||$)/.test(i.notes || '') ? ' · <span class="ct-nova">★ nova serija</span>' : ''}</span>
              <span class="ct-text">${escCt(i.text)}</span>${b ? `<div class="ct-b">B: ${escCt(b)}</div>` : ''}
              ${CT_EXPLAIN_PHASES.has(i.phase) && String(i.text || '').trim() ? `<button type="button" class="ct-explain-btn" data-ct-explain="${escCt(i.text + (b ? '\n' + b : ''))}" aria-expanded="false">Kaj pomeni?</button><div class="ct-explain" hidden></div>` : ''}</div>
              <span class="ct-m">${i.meters} m<span class="ct-km" title="Skupaj do konca te serije (km)">${ctKm(soFar)}</span></span></div>`;
          }).join('')}
          <div class="ct-foot"><strong>${t.total_meters || items.reduce((a, i) => a + (i.meters || 0), 0)} m${t.estimated_minutes ? ` · ~${t.estimated_minutes} min` : ''}</strong>
            <a href="treningi.html?datum=${escCt(ymd)}">Uredi v Treningih</a></div>
          ${window.TreningOcena && TreningOcena.canRate(t) ? `<div data-ocena="${escCt(t.id)}"></div>` : ''}
        </div>`;
      }).join('');
      box.querySelectorAll('[data-ocena]').forEach(el => TreningOcena.render(el, data.find(t => t.id === el.dataset.ocena), supabase));
      box.querySelectorAll('[data-ct-explain]').forEach(btn => btn.addEventListener('click', () => toggleCtExplain(btn)));
      box.hidden = false;
      if (jump) jump.hidden = false;
    }

    function openModal(modalEl){ modalEl.style.display = "flex"; modalEl.setAttribute("aria-hidden", "false"); }
    function closeModal(modalEl){ modalEl.style.display = "none"; modalEl.setAttribute("aria-hidden", "true"); }

    elCloseModalBtn.addEventListener("click", async ()=>{ 
      // Osveži podatke za dan, ko se zapre modal, da se barvno kodiranje posodobi
      if (modalCtx.date && modalCtx.termId) {
        await refreshDayData(modalCtx.date);
        clearAttendanceCacheForTerm(modalCtx.date, modalCtx.termId);
      }
      closeModal(elModal); 
      renderMonth();
    });

    // Event listener za gumb "Ponastavi trening"
    const elResetAttendanceBtn = document.getElementById('resetAttendanceBtn');
    if (elResetAttendanceBtn) {
      elResetAttendanceBtn.addEventListener('click', async () => {
        if (!modalCtx.date || !modalCtx.termId) return;
        
        const confirmed = confirm('Ali ste prepričani, da želite ponastaviti vso prisotnost za ta trening? To bo izbrisalo vse vnesene podatke o prisotnosti plavalcev in trenerjev.');
        if (!confirmed) return;
        
        try {
          const ymd = iso(modalCtx.date);
          const termId = modalCtx.termId;
          
          // Izbriši vso prisotnost plavalcev za ta termin
          const { error: attendanceError } = await supabase
            .from('attendance')
            .delete()
            .eq('date', ymd)
            .eq('term_id', termId);
          
          if (attendanceError) {
            console.error('Napaka pri brisanju prisotnosti plavalcev:', attendanceError);
            showToast('Napaka pri brisanju prisotnosti plavalcev.', 'error');
            return;
          }
          
          // Izbriši vso prisotnost trenerjev za ta termin
          const { error: trainerAttendanceError } = await supabase
            .from('trainer_attendance')
            .delete()
            .eq('date', ymd)
            .eq('term_id', termId);
          
          if (trainerAttendanceError) {
            console.error('Napaka pri brisanju prisotnosti trenerjev:', trainerAttendanceError);
            showToast('Napaka pri brisanju prisotnosti trenerjev.', 'error');
            return;
          }
          
          // Počisti lokalne podatke
          if (attendance[ymd] && attendance[ymd][termId]) {
            delete attendance[ymd][termId];
          }
          
          if (trainerAttendance[ymd] && trainerAttendance[ymd][termId]) {
            delete trainerAttendance[ymd][termId];
          }
          
          // Počisti cache
          clearCache();
          
          // Osveži modal
          await refreshModalData(modalCtx.date, modalCtx.termId);
          renderMonth();
          
          showToast('Prisotnost je bila uspešno ponastavljena.', 'success');
          
        } catch (error) {
          console.error('Napaka pri ponastavitvi prisotnosti:', error);
          showToast('Napaka pri ponastavitvi prisotnosti.', 'error');
        }
      });
    }

    elModal.addEventListener("click", async (e)=>{
      if(e.target === elModal){
        // Osveži podatke za dan, ko se zapre modal, da se barvno kodiranje posodobi
        if (modalCtx.date && modalCtx.termId) {
          await refreshDayData(modalCtx.date);
          clearAttendanceCacheForTerm(modalCtx.date, modalCtx.termId);
        }
        closeModal(elModal);
        renderMonth();
      }
    });

    elAddToEventBtn.addEventListener("click", async ()=>{
      const swimmerId = elModalSwimmerSelect.value;
      const swimmer = swimmers.find(s=>s.id === swimmerId);
      if(!swimmer) return;

      const ymd = iso(modalCtx.date);
      
      // POPRAVEK: Ne dodelimo plavalca terminu, če ga dodajamo v trening
      // To omogoča, da se plavalec prikaže kot nadomestni, ne pa kot stalni
      // Če želite plavalca dodeliti terminu kot stalnega, uporabite admin stran
      
      // Dodaj samo prisotnost (za stalne in nadomestne plavalce)
      const { error } = await supabase
        .from('attendance')
        .upsert({ date: ymd, term_id: modalCtx.termId, swimmer_id: swimmer.id, status: true }, { onConflict: ['date', 'term_id', 'swimmer_id'] });
      
      if (error) { 
        console.error('Napaka pri dodajanju plavalca v trening:', error);
        showToast('Napaka pri dodajanju v nadomeščanje.', 'error');
      } else {
        await refreshDayData(modalCtx.date);
        openEvent(modalCtx.date, modalCtx.termId);
        renderMonth();
        showToast('Plavalec dodan v nadomeščanje.', 'success');
      }
    });

    // Debouncing za navigacijo
    let navigationTimeout;
    function debouncedRender() {
      clearTimeout(navigationTimeout);
      navigationTimeout = setTimeout(() => {
        refreshCalendarForCurrentMonth();
      }, 80);
    }
    
    // ===== Navigacija =====
    elPrev.addEventListener("click", ()=>{ viewDate.setMonth(viewDate.getMonth()-1); debouncedRender(); });
    elNext.addEventListener("click", ()=>{ viewDate.setMonth(viewDate.getMonth()+1); debouncedRender(); });
    if (elToday) {
      elToday.addEventListener("click", () => {
        const now = new Date();
        viewDate = new Date(now.getFullYear(), now.getMonth(), 1);
        debouncedRender();
      });
    }

    // ===== Nalaganje podatkov =====
    async function loadTerms() {
      if (useLocalStorage) {
        // Uporaba localStorage
        const termsData = localStorage.getItem('terms');
        if (termsData) {
          const data = JSON.parse(termsData);
          TERMS = data.map(t => ({
            ...t,
            label: `${DAY_SHORT_NAME[t.day]} ${t.start_time.slice(0, 5)}–${t.end_time.slice(0, 5)}`
          }));
          ALL_TERMS = TERMS.slice();
          applyVisibleTermsFilter();
        }
      } else {
        // Uporaba Supabase (ko bo CORS problem rešen)
        try {
          const { data, error } = await supabase.from('terms').select('*');
          if (error) {
            console.error('Napaka pri nalaganju terminov:', error);
          } else {
            ALL_TERMS = (data || []).map(t => ({
              ...t,
              label: `${DAY_SHORT_NAME[t.day]} ${t.start_time.slice(0, 5)}–${t.end_time.slice(0, 5)}`
            }));
            applyVisibleTermsFilter();
          }
        } catch (error) {
          console.error('Napaka pri nalaganju terminov:', error);
        }
      }
    }

    async function loadSwimmers() {
      if (useLocalStorage) {
        // Uporaba localStorage
        const swimmersData = localStorage.getItem('swimmers');
        if (swimmersData) {
          swimmers = JSON.parse(swimmersData);
        }
      } else {
        // Uporaba Supabase (ko bo CORS problem rešen)
        try {
          const { data, error } = await supabase.from('swimmers').select('*');
          if (error) console.error('Napaka pri nalaganju plavalcev:', error);
          else swimmers = data;
        } catch (error) {
          console.error('Napaka pri nalaganju plavalcev:', error);
        }
      }
    }

    // Funkcija za nalaganje dodelitev plavalcev terminom z datumi
    async function loadSwimmerTermAssignments() {
      if (useLocalStorage) {
        // Uporaba localStorage (za kompatibilnost)
        const assignmentsData = localStorage.getItem('swimmerTermAssignments');
        if (assignmentsData) {
          swimmerTermAssignments = JSON.parse(assignmentsData);
        }
      } else {
        // Uporaba Supabase
        try {
          const { data, error } = await supabase
            .from('swimmer_term_assignments')
            .select('*');
          
          if (error) {
            console.error('Napaka pri nalaganju dodelitev plavalcev terminom:', error);
          } else {
            // Organiziraj podatke po swimmer_id in term_id za hitrejše iskanje
            swimmerTermAssignments = {};
            (data || []).forEach(assignment => {
              const key = `${assignment.swimmer_id}-${assignment.term_id}`;
              if (!swimmerTermAssignments[key]) {
                swimmerTermAssignments[key] = [];
              }
              swimmerTermAssignments[key].push({
                assigned_from_date: assignment.assigned_from_date,
                assigned_to_date: assignment.assigned_to_date
              });
            });
          }
        } catch (error) {
          console.error('Napaka pri nalaganju dodelitev plavalcev terminom:', error);
        }
      }
    }

    // Funkcija za preverjanje, ali je plavalec dodeljen terminu na določen datum
    function isSwimmerAssignedToTermOnDate(swimmerId, termId, date) {
      const ymd = iso(date);
      const key = `${swimmerId}-${termId}`;
      const assignments = swimmerTermAssignments[key] || [];
      
      // Preveri, ali obstaja dodelitev, ki velja za ta datum
      return assignments.some(assignment => {
        const fromDate = assignment.assigned_from_date;
        const toDate = assignment.assigned_to_date;
        
        // Če ni assigned_to_date, velja do neskončno
        if (!toDate) {
          return ymd >= fromDate;
        }
        // Če je assigned_to_date, mora biti datum med from in to
        return ymd >= fromDate && ymd <= toDate;
      });
    }

    async function loadAttendance() {
      if (useLocalStorage) {
        // Uporaba localStorage
        const attendanceData = localStorage.getItem('attendance');
        if (attendanceData) {
          const data = JSON.parse(attendanceData);
          attendance = data.reduce((acc, row) => {
            const date = row.date;
            if (!acc[date]) acc[date] = {};
            if (!acc[date][row.term_id]) acc[date][row.term_id] = {};
            acc[date][row.term_id][row.swimmer_id] = row.status;
            return acc;
          }, {});
        }
      } else {
        // Uporaba Supabase (ko bo CORS problem rešen)
        try {
          // Naloži vse podatke iz baze - uporabimo paginacijo, da zagotovimo, da se naložijo vsi podatki
          let allData = [];
          let from = 0;
          const pageSize = 1000;
          let hasMore = true;
          
          while (hasMore) {
            const { data: pageData, error: pageError } = await supabase
              .from('attendance')
              .select('*')
              .range(from, from + pageSize - 1);
            
            if (pageError) {
              console.error('Napaka pri nalaganju prisotnosti:', pageError);
              hasMore = false;
            } else {
              if (pageData && pageData.length > 0) {
                allData = allData.concat(pageData);
                from += pageSize;
                hasMore = pageData.length === pageSize;
              } else {
                hasMore = false;
              }
            }
          }
          
          const data = allData;
          const error = null;
          if (error) console.error('Napaka pri nalaganju prisotnosti:', error);
          else {
            // Pomembno: inicializiraj attendance kot prazen objekt, če še ni
            if (!attendance) attendance = {};
            
            // Shranimo vse podatke iz baze - uporabimo reduce, da zgradimo strukturo
            const newAttendance = {};
            data.forEach(row => {
              const date = row.date;
              if (!newAttendance[date]) newAttendance[date] = {};
              if (!newAttendance[date][row.term_id]) newAttendance[date][row.term_id] = {};
              newAttendance[date][row.term_id][row.swimmer_id] = row.status;
            });
            
            
            // Nadomestimo celoten attendance objekt z novimi podatki
            attendance = newAttendance;
          
          }
        } catch (error) {
          console.error('Napaka pri nalaganju prisotnosti:', error);
        }
      }
    }

        async function loadTermStatus() {
      if (useLocalStorage) {
        // Uporaba localStorage
        const termStatusData = localStorage.getItem('termStatus');
        if (termStatusData) {
          const data = JSON.parse(termStatusData);
          termStatus = data.reduce((acc, row) => {
            const date = row.date;
            if (!acc[date]) acc[date] = {};
            acc[date][row.term_id] = { status: row.status, note: row.note, notes: row.notes };
            return acc;
          }, {});
        }
      } else {
        // Uporaba Supabase (ko bo CORS problem rešen)
        try {
          const { data, error } = await supabase.from('term_status').select('*');
          if (error) console.error('Napaka pri nalaganju statusa terminov:', error);
          else {
            termStatus = data.reduce((acc, row) => {
              const date = row.date;
              if (!acc[date]) acc[date] = {};
              acc[date][row.term_id] = { status: row.status, note: row.note, notes: row.notes };
            return acc;
          }, {});
          }
        } catch (error) {
          console.error('Napaka pri nalaganju statusa terminov:', error);
        }
      }
    }

    async function loadTrainers() {
      if (useLocalStorage) {
        // Uporaba localStorage
        const trainersData = localStorage.getItem('trainers');
        if (trainersData) {
          trainers = JSON.parse(trainersData);
        }
      } else {
        // Uporaba Supabase
        try {
          const { data, error } = await supabase.from('trainers').select('*');
          if (error) console.error('Napaka pri nalaganju trenerjev:', error);
          else trainers = data;
        } catch (error) {
          console.error('Napaka pri nalaganju trenerjev:', error);
        }
      }
    }

    async function loadTrainerAttendance() {
      if (useLocalStorage) {
        // Uporaba localStorage
        const trainerAttendanceData = localStorage.getItem('trainerAttendance');
        if (trainerAttendanceData) {
          const data = JSON.parse(trainerAttendanceData);
          trainerAttendance = data.reduce((acc, row) => {
            const date = row.date;
            if (!acc[date]) acc[date] = {};
            if (!acc[date][row.term_id]) acc[date][row.term_id] = {};
            acc[date][row.term_id][row.trainer_id] = { present: row.present, note: row.note };
            return acc;
          }, {});
        }
      } else {
        // Uporaba Supabase
        try {
          const { data, error } = await supabase.from('trainer_attendance').select('*');
          if (error) console.error('Napaka pri nalaganju prisotnosti trenerjev:', error);
          else {
            trainerAttendance = data.reduce((acc, row) => {
              const date = row.date;
              if (!acc[date]) acc[date] = {};
              if (!acc[date][row.term_id]) acc[date][row.term_id] = {};
              acc[date][row.term_id][row.trainer_id] = { present: row.present, note: row.note };
              return acc;
            }, {});
          }
        } catch (error) {
          console.error('Napaka pri nalaganju prisotnosti trenerjev:', error);
        }
      }
    }

    async function loadAllData() {
      setCalendarLoading(true);
      try {
        // Podrobnosti meseca se nalagajo hkrati z osnovnimi podatki, ne šele za njimi.
        const details = loadMonthDetailData();
        await Promise.all([
          loadTerms(),
          loadSwimmers(),
          loadSwimmerTermAssignments(),
          loadTrainers()
        ]);
        clearCache();
        renderMonth(false);
        updateCalendarStatusBanner();
        await details;
        clearCache();
        renderMonth(true);
        updateCalendarStatusBanner();
      } catch (err) {
        console.error('Napaka pri nalaganju podatkov koledarja:', err);
      } finally {
        setCalendarLoading(false);
      }
    }



    // ===== Event listenerji za prostor opomb trenerjev =====
    const saveTrainerNotesBtn = document.getElementById('saveTrainerNotesBtn');
    const cancelTrainerNotesBtn = document.getElementById('cancelTrainerNotesBtn');
    const trainerNotesSection = document.getElementById('trainerNotesSection');

    if (saveTrainerNotesBtn) {
      saveTrainerNotesBtn.addEventListener('click', async () => {
        const date = trainerNotesSection.getAttribute('data-date');
        const termId = trainerNotesSection.getAttribute('data-term-id');
        const trainerId = trainerNotesSection.getAttribute('data-trainer-id');
        const substituteTrainerId = document.getElementById('trainerNotesInput').value.trim();
        const substituteTrainerName = document.getElementById('trainerNotesTextarea').value.trim();

        if (substituteTrainerId || substituteTrainerName) {
          if (substituteTrainerId) {
            // Če je izbran trener iz dropdown-a - doda prisotnost nadomestnega trenerja
            const substituteTrainer = trainers.find(t => t.id === substituteTrainerId);
            
            if (substituteTrainer) {
              // Shrani opombo o nadomestnem trenerju pri originalnem trenerju (brez ID-ja)
              await updateTrainerAttendance(date, termId, trainerId, false, `Nadomešča: ${substituteTrainer.first_name} ${substituteTrainer.last_name}`);
              
              // Shrani prisotnost nadomestnega trenerja kot prisoten (privzeto)
              await updateTrainerAttendance(date, termId, substituteTrainer.id, true);
              
              // Posodobi lokalne podatke
              if (!trainerAttendance[date]) trainerAttendance[date] = {};
              if (!trainerAttendance[date][termId]) trainerAttendance[date][termId] = {};
              trainerAttendance[date][termId][substituteTrainer.id] = { present: true, note: '' };
            }
          } else {
            // Če je vneseno ime novega trenerja - shrani kot opombo
            const noteToSave = substituteTrainerName;
            // Shrani opombo o nadomestnem trenerju
            await updateTrainerAttendance(date, termId, trainerId, false, noteToSave);
          }
          
          await refreshModalData(new Date(date), termId);
          hideTrainerNotesSection();
        } else {
          showToast('Izberite nadomestnega trenerja ali vnesite ime.', 'warning');
        }
      });
    }

    if (cancelTrainerNotesBtn) {
      cancelTrainerNotesBtn.addEventListener('click', () => {
        hideTrainerNotesSection();
      });
    }

    // ===== Event listener za osvežitev koledarja ob dodelitvi/odstranitvi plavalca terminu =====
    async function refreshCalendarForTerm(termId) {
      // Osveži seznam plavalcev in dodelitve iz baze, da se pravilno izračuna getAttendanceStatus
      await loadSwimmers();
      await loadSwimmerTermAssignments();
      
      // Osveži cache za vse datume, kjer se ta termin izvaja
      const currentMonth = viewDate.getMonth();
      const currentYear = viewDate.getFullYear();
      const monthStart = new Date(currentYear, currentMonth, 1);
      const monthEnd = new Date(currentYear, currentMonth + 1, 0);
      
      for (let d = 1; d <= monthEnd.getDate(); d++) {
        const date = new Date(currentYear, currentMonth, d);
        const todays = getTermsForDate(date);
        todays.forEach(t => {
          if (t.id === termId) {
            clearAttendanceCacheForTerm(date, termId);
            updateDayColor(date, termId);
          }
        });
      }
    }
    
    // Event listener za localStorage (druga okna)
    window.addEventListener('storage', (e) => {
      if (e.key === 'swimmerTermAssigned' && e.newValue) {
        try {
          const data = JSON.parse(e.newValue);
          refreshCalendarForTerm(data.termId);
        } catch (error) {
          console.error('Napaka pri osvežitvi koledarja:', error);
        }
      } else if (e.key === 'swimmerTermRemoved' && e.newValue) {
        try {
          const data = JSON.parse(e.newValue);
          refreshCalendarForTerm(data.termId);
        } catch (error) {
          console.error('Napaka pri osvežitvi koledarja:', error);
        }
      }
    });
    
    // Event listener za window.postMessage (ista okna)
    window.addEventListener('message', (e) => {
      if (e.data && e.data.type === 'swimmerTermAssigned') {
        refreshCalendarForTerm(e.data.data.termId);
      } else if (e.data && e.data.type === 'swimmerTermRemoved') {
        refreshCalendarForTerm(e.data.data.termId);
      }
    });

    // ===== Inicializacija =====
    async function initApp() {
      const ok = await requireAuth();
      if (!ok) return;
      await loadAllData();
    }
    initApp();
});
