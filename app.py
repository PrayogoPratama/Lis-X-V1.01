import streamlit as st
import streamlit.components.v1 as components
import time
from gemini_service import generate_questions, generate_material

# --- CONFIGURATION ---
st.set_page_config(
    page_title="Lis X - Listening Mastery",
    page_icon="🎧",
    layout="centered",
    initial_sidebar_state="collapsed"
)

# --- STYLES ---
st.markdown("""
<style>
    .stButton button {
        width: 100%;
        border-radius: 10px;
        height: 3em;
        font-weight: 600;
    }
    .level-card {
        padding: 20px;
        border-radius: 15px;
        border: 1px solid #e2e8f0;
        margin-bottom: 20px;
        transition: transform 0.2s;
    }
    .level-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
    }
    .status-badge {
        padding: 4px 12px;
        border-radius: 9999px;
        font-size: 0.8em;
        font-weight: bold;
        float: right;
    }
</style>
""", unsafe_allow_html=True)

# --- CONSTANTS ---
LEVEL_CONFIGS = {
    1: {"name": "The Decoder", "sub": "Phonetics & Vocab", "desc": "Master basic perception & sounds.", "focus": "Adjectives, Sounds"},
    2: {"name": "The Connector", "sub": "Sentence & Detail", "desc": "Focus on phrases & details.", "focus": "Prepositions, Dialogues"},
    3: {"name": "The Strategist", "sub": "Discourse & Inference", "desc": "Global meaning & monologues.", "focus": "Inference, Note Taking"}
}
PASSING_SCORE = 75
DIAGNOSTIC_L1 = 40
DIAGNOSTIC_L2 = 70

# --- HELPER COMPONENTS ---

def audio_player(text, key_suffix):
    """
    Renders a custom HTML component that uses the browser's Web Speech API.
    This avoids generating audio files on the server.
    """
    # Using a unique ID for the button to ensure Streamlit handles it correctly if needed,
    # though here we use pure Client-Side JS.
    html_code = f"""
    <div style="
        display: inline-flex; 
        align-items: center; 
        gap: 10px; 
        background: white; 
        border: 1px solid #e2e8f0; 
        padding: 8px 16px; 
        border-radius: 9999px; 
        box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
        font-family: sans-serif;
    ">
        <div style="background: #e0e7ff; padding: 6px; border-radius: 50%; display:flex; align-items:center;">
             <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4f46e5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
        </div>
        <button onclick="speakText(this)" data-text="{text.replace('"', '&quot;')}" style="
            background: none;
            border: none;
            cursor: pointer;
            color: #334155;
            font-weight: 600;
            font-size: 14px;
            display: flex;
            align-items: center;
            gap: 6px;
        ">
            Play Audio
        </button>
    </div>
    <script>
        function speakText(btn) {{
            window.speechSynthesis.cancel();
            const text = btn.getAttribute('data-text');
            const msg = new SpeechSynthesisUtterance(text);
            msg.lang = 'en-US';
            msg.rate = 0.9;
            window.speechSynthesis.speak(msg);
            
            // visual feedback
            const originalText = btn.innerText;
            btn.innerText = "Playing...";
            btn.style.color = "#4f46e5";
            msg.onend = function() {{
                btn.innerText = originalText;
                btn.style.color = "#334155";
            }};
        }}
    </script>
    """
    components.html(html_code, height=60)

# --- STATE MANAGEMENT ---

if 'view' not in st.session_state:
    st.session_state.view = 'login'
if 'user' not in st.session_state:
    st.session_state.user = ''
if 'progress' not in st.session_state:
    st.session_state.progress = {
        'unlocked': [],
        'scores': {1: 0, 2: 0, 3: 0},
        'diagnostic_score': 0
    }
if 'current_level' not in st.session_state:
    st.session_state.current_level = None
if 'level_stage' not in st.session_state:
    st.session_state.level_stage = 'material' # material, practice, simulation, remedial
if 'content_cache' not in st.session_state:
    st.session_state.content_cache = None
if 'quiz_state' not in st.session_state:
    st.session_state.quiz_state = {'index': 0, 'answers': {}, 'finished': False, 'score': 0}

# --- VIEW CONTROLLERS ---

def render_login():
    st.title("🎧 Lis X")
    st.subheader("Mastering Listening Skills")
    st.info("A smart, adaptive listening skill mastery application for Grade 10.")
    
    with st.form("login_form"):
        name = st.text_input("Enter your name")
        submitted = st.form_submit_button("Start Learning")
        
        if submitted and name:
            st.session_state.user = name
            st.session_state.view = 'onboarding'
            st.rerun()

def render_onboarding():
    st.title("Diagnostic Test")
    st.write("Let's assess your current level.")
    
    if st.session_state.content_cache is None:
        with st.spinner("Generating Diagnostic Test..."):
            questions = generate_questions('diagnostic', 10)
            st.session_state.content_cache = {'questions': questions}
            st.session_state.quiz_state = {'index': 0, 'answers': {}, 'finished': False, 'score': 0}
            st.rerun()
            
    _render_quiz_interface(st.session_state.content_cache['questions'], is_diagnostic=True)

def render_dashboard():
    # Header
    col1, col2 = st.columns([3, 1])
    with col1:
        st.title(f"Welcome, {st.session_state.user} 👋")
    with col2:
        if st.button("Logout", type="secondary"):
            st.session_state.clear()
            st.rerun()
            
    st.markdown("---")
    st.subheader("Your Learning Path")
    
    unlocked = st.session_state.progress['unlocked']
    scores = st.session_state.progress['scores']
    
    cols = st.columns(3)
    for i, level_id in enumerate([1, 2, 3]):
        config = LEVEL_CONFIGS[level_id]
        is_unlocked = level_id in unlocked
        score = scores.get(level_id, 0)
        
        with cols[i]:
            card_style = "border-color: #4f46e5; background-color: #eff6ff;" if is_unlocked else "border-color: #e2e8f0; background-color: #f8fafc; opacity: 0.7;"
            
            with st.container():
                st.markdown(f"""
                <div class="level-card" style="{card_style}">
                    <h3>Level {level_id}</h3>
                    <p style="color:#4f46e5; font-weight:bold;">{config['name']}</p>
                    <p style="font-size:0.9em; height: 60px;">{config['desc']}</p>
                </div>
                """, unsafe_allow_html=True)
                
                if score > 0:
                    st.progress(score / 100)
                    st.caption(f"Best Score: {int(score)}%")
                
                if is_unlocked:
                    if st.button(f"Enter Level {level_id}", key=f"btn_lvl_{level_id}"):
                        st.session_state.current_level = level_id
                        st.session_state.level_stage = 'material'
                        st.session_state.content_cache = None # Reset content for fresh load
                        st.session_state.view = 'level'
                        st.rerun()
                else:
                    st.button("Locked", disabled=True, key=f"btn_lock_{level_id}")

def render_level_view():
    lvl = st.session_state.current_level
    stage = st.session_state.level_stage
    config = LEVEL_CONFIGS[lvl]
    
    # Navigation Bar
    col1, col2 = st.columns([1, 4])
    with col1:
        if st.button("← Back"):
            st.session_state.view = 'dashboard'
            st.rerun()
    with col2:
        st.subheader(f"Level {lvl}: {config['name']} - {stage.capitalize()}")
    
    # Content Logic
    if stage == 'material' or stage == 'remedial':
        _render_material_phase(lvl, config, stage)
    elif stage == 'practice' or stage == 'simulation':
        _render_quiz_phase(lvl, config, stage)

def _render_material_phase(lvl, config, stage):
    if st.session_state.content_cache is None:
        with st.spinner("Preparing your lesson..."):
            topic = config['focus'] if stage == 'material' else f"Remedial for {config['focus']}, simple terms"
            material = generate_material(lvl, topic)
            st.session_state.content_cache = material
            st.rerun()
    
    mat = st.session_state.content_cache
    
    st.markdown(f"## {mat['title']}")
    st.markdown(mat['content'])
    
    st.info("🔊 Listen to the lesson summary:")
    audio_player(mat.get('audioScript', mat['content'][:200]), "summary")
    
    st.markdown("### Examples")
    for idx, ex in enumerate(mat['examples']):
        with st.container():
            st.markdown(f"**Example {idx+1}:** *{ex['text']}*")
            audio_player(ex['audio'], f"ex_{idx}")
            st.markdown("---")
            
    if st.button("Go to Practice →", type="primary"):
        st.session_state.level_stage = 'practice' if stage == 'material' else 'practice' # Remedial goes back to practice usually, or material again? App flow says Remedial -> Material. Let's send to Practice to test again.
        st.session_state.content_cache = None
        st.rerun()

def _render_quiz_phase(lvl, config, stage):
    if st.session_state.content_cache is None:
        with st.spinner(f"Generating {stage} questions..."):
            count = 5 if stage == 'practice' else 10
            questions = generate_questions(lvl, count, f"{stage} mode")
            st.session_state.content_cache = {'questions': questions}
            st.session_state.quiz_state = {'index': 0, 'answers': {}, 'finished': False, 'score': 0}
            st.rerun()
            
    questions = st.session_state.content_cache['questions']
    _render_quiz_interface(questions, is_diagnostic=False, stage=stage)

def _render_quiz_interface(questions, is_diagnostic=False, stage=""):
    qs = st.session_state.quiz_state
    
    if qs['finished']:
        _render_quiz_results(is_diagnostic, stage, len(questions))
        return

    # Progress bar
    progress = (qs['index'] + 1) / len(questions)
    st.progress(progress)
    
    q = questions[qs['index']]
    
    st.markdown(f"**Question {qs['index'] + 1} of {len(questions)}**")
    
    # Audio
    st.write("🔊 Listen carefully:")
    audio_player(q['audioScript'], f"q_{q['id']}")
    
    st.markdown(f"### {q['questionText']}")
    
    # Options
    # Using radio is tricky because we need to clear selection on next question.
    # We use a key based on index.
    
    selection = st.radio(
        "Choose answer:", 
        q['options'], 
        key=f"q_radio_{qs['index']}",
        index=None
    )
    
    if st.button("Submit Answer", type="primary", disabled=(selection is None)):
        # Record answer
        selected_idx = q['options'].index(selection)
        qs['answers'][qs['index']] = selected_idx
        
        # Calculate intermediate score if needed or just wait till end
        # Next question
        if qs['index'] < len(questions) - 1:
            qs['index'] += 1
            st.rerun()
        else:
            # Finish
            correct_count = 0
            for i, q_item in enumerate(questions):
                if qs['answers'].get(i) == q_item['correctAnswer']:
                    correct_count += 1
            
            final_score = (correct_count / len(questions)) * 100
            qs['score'] = final_score
            qs['finished'] = True
            st.rerun()

def _render_quiz_results(is_diagnostic, stage, total_q):
    score = st.session_state.quiz_state['score']
    
    st.markdown(f"<h1 style='text-align:center; color:{'green' if score >= PASSING_SCORE or is_diagnostic else 'red'}'>{int(score)}%</h1>", unsafe_allow_html=True)
    st.markdown(f"<p style='text-align:center'>Score</p>", unsafe_allow_html=True)
    
    if is_diagnostic:
        if score >= DIAGNOSTIC_L2:
            msg = "Great job! You unlocked all levels."
            new_levels = [1, 2, 3]
        elif score >= DIAGNOSTIC_L1:
            msg = "Good start! Levels 1 & 2 are unlocked."
            new_levels = [1, 2]
        else:
            msg = "Let's start from the basics. Level 1 unlocked."
            new_levels = [1]
            
        st.success(msg)
        if st.button("Go to Dashboard"):
            st.session_state.progress['diagnostic_score'] = score
            st.session_state.progress['unlocked'] = new_levels
            st.session_state.view = 'dashboard'
            st.rerun()
            
    else:
        # Normal Level Flow
        passed = score >= PASSING_SCORE
        
        if passed:
            st.balloons()
            st.success("You passed!")
            if stage == 'simulation':
                msg = "Level Complete! Next level unlocked."
                st.write(msg)
                
                # Update progress
                lvl = st.session_state.current_level
                # Unlock next
                current_unlocked = st.session_state.progress['unlocked']
                if lvl == 1 and 2 not in current_unlocked:
                    current_unlocked.append(2)
                elif lvl == 2 and 3 not in current_unlocked:
                    current_unlocked.append(3)
                
                # Update score
                st.session_state.progress['scores'][lvl] = max(st.session_state.progress['scores'][lvl], score)
                
                if st.button("Return to Dashboard"):
                    st.session_state.view = 'dashboard'
                    st.rerun()
            else:
                st.write("Ready for the real test?")
                if st.button("Start Simulation"):
                    st.session_state.level_stage = 'simulation'
                    st.session_state.content_cache = None
                    st.rerun()
        else:
            st.error("You didn't reach the passing score (75%).")
            if stage == 'simulation':
                st.warning("We recommend reviewing the material in the Remedial section.")
                if st.button("Go to Remedial"):
                    st.session_state.level_stage = 'remedial'
                    st.session_state.content_cache = None
                    st.rerun()
            else:
                if st.button("Try Practice Again"):
                    st.session_state.quiz_state = {'index': 0, 'answers': {}, 'finished': False, 'score': 0}
                    st.rerun()
                    
        if st.button("Back to Dashboard"):
            st.session_state.view = 'dashboard'
            st.rerun()


# --- MAIN ENTRY ---

def main():
    if st.session_state.view == 'login':
        render_login()
    elif st.session_state.view == 'onboarding':
        render_onboarding()
    elif st.session_state.view == 'dashboard':
        render_dashboard()
    elif st.session_state.view == 'level':
        render_level_view()

if __name__ == "__main__":
    main()
