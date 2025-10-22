from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import google.generativeai as genai
import os
from datetime import datetime
import json
from dotenv import load_dotenv
import firebase_admin
from firebase_admin import credentials, firestore
from typing import List, Dict

# Load environment variables
load_dotenv()

# Initialize FastAPI
app = FastAPI(title="G-One API", version="1.0.0")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Gemini API
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
model = genai.GenerativeModel("gemini-2.0-flash")

# Initialize Firebase
try:
    cred = credentials.Certificate(os.getenv("FIREBASE_CREDENTIALS_PATH"))
    firebase_admin.initialize_app(cred)
    db = firestore.client()
    print("Firebase initialized successfully.")
except Exception as e:
    print(f"Firebase initialization warning: {e}")
    db = None

# Pydantic Models
class SymptomAnalysisRequest(BaseModel):
    symptoms: str
    userId: str
    age: Optional[int] = None
    gender: Optional[str] = None

class Disease(BaseModel):
    disease: str
    confidence: float
    advice: str
    severity: str

class AnalysisResponse(BaseModel):
    status: str
    predictions: List[Disease]
    timestamp: str
    analysisId: str

class HealthNote(BaseModel):
    userId: str
    note: str
    date: Optional[str] = None

class Medication(BaseModel):
    userId: str
    name: str
    dosage: str
    time: str
    frequency: str

class CoachRequest(BaseModel):
    userId: str
    period: Optional[str] = "week"

class ReportRequest(BaseModel):
    userId: str
    startDate: Optional[str] = None
    endDate: Optional[str] = None

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    message: str
    userId: str
    conversationHistory: Optional[List[Dict]] = []

class ChatResponse(BaseModel):
    response: str
    timestamp: str

# Health Analysis Endpoint
@app.post("/api/analyze", response_model=AnalysisResponse)
async def analyze_symptoms(request: SymptomAnalysisRequest):
    try:
        # Create enhanced prompt for Gemini
        prompt = f"""You are an AI medical assistant. Analyze the following symptoms and provide a detailed assessment.

Symptoms: {request.symptoms}
{f"Age: {request.age}" if request.age else ""}
{f"Gender: {request.gender}" if request.gender else ""}

Please provide:
1. Top 3 most likely conditions/diseases
2. Confidence percentage (0-100) for each
3. Brief advice for each condition
4. Severity level (Mild, Moderate, Severe)

Format your response as a JSON array with this structure:
[
  {{
    "disease": "Disease name",
    "confidence": 85,
    "advice": "Recommended actions",
    "severity": "Mild/Moderate/Severe"
  }}
]

Important: Base confidence on symptom specificity and commonality. Provide practical, actionable advice. Always recommend consulting a doctor for persistent or severe symptoms."""

        # Generate content with Gemini
        response = model.generate_content(prompt)
        response_text = response.text.strip()
        
        # Extract JSON from response
        json_start = response_text.find('[')
        json_end = response_text.rfind(']') + 1
        
        if json_start != -1 and json_end > json_start:
            json_text = response_text[json_start:json_end]
            predictions = json.loads(json_text)
        else:
            # Fallback parsing
            predictions = [
                {
                    "disease": "Common Cold",
                    "confidence": 70,
                    "advice": "Rest, stay hydrated, and take over-the-counter medications. Consult a doctor if symptoms worsen.",
                    "severity": "Mild"
                },
                {
                    "disease": "Flu (Influenza)",
                    "confidence": 20,
                    "advice": "Monitor symptoms closely. Consider antiviral medication if diagnosed early.",
                    "severity": "Moderate"
                },
                {
                    "disease": "Viral Infection",
                    "confidence": 10,
                    "advice": "Rest and supportive care. See a doctor if symptoms persist beyond 7 days.",
                    "severity": "Mild"
                }
            ]
        
        # Normalize confidence values
        for pred in predictions:
            if pred['confidence'] > 100:
                pred['confidence'] = pred['confidence'] / 10
            pred['confidence'] = round(pred['confidence'], 2)
        
        # Generate analysis ID
        analysis_id = f"analysis_{request.userId}_{int(datetime.now().timestamp())}"
        timestamp = datetime.now().isoformat()
        
        # Save to Firestore
        if db:
            try:
                analysis_data = {
                    'userId': request.userId,
                    'symptoms': request.symptoms,
                    'predictions': predictions,
                    'timestamp': timestamp,
                    'analysisId': analysis_id
                }
                db.collection('analyses').document(analysis_id).set(analysis_data)
            except Exception as e:
                print(f"Firestore save error: {e}")
        
        return AnalysisResponse(
            status="success",
            predictions=[Disease(**pred) for pred in predictions[:3]],
            timestamp=timestamp,
            analysisId=analysis_id
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

# Health Coach Endpoint
@app.post("/api/coach")
async def get_health_coaching(request: CoachRequest):
    try:
        # Fetch user's history from Firestore
        user_data = []
        if db:
            try:
                analyses = db.collection('analyses').where('userId', '==', request.userId).order_by('timestamp', direction=firestore.Query.DESCENDING).limit(10).stream()
                user_data = [doc.to_dict() for doc in analyses]
            except Exception as e:
                print(f"Firestore fetch error: {e}")
        
        # Create coaching prompt
        history_summary = "\n".join([
            f"- {item.get('symptoms', 'N/A')} (Date: {item.get('timestamp', 'N/A')[:10]})"
            for item in user_data[:5]
        ]) if user_data else "No previous data available"
        
        prompt = f"""You are a compassionate AI Health Coach. Based on the user's health history, provide personalized wellness advice.

Recent Health History:
{history_summary}

Provide a comprehensive health coaching report including:
1. **Progress Assessment**: Identify positive trends and improvements
2. **Areas of Concern**: Note any recurring symptoms or patterns
3. **Lifestyle Recommendations**: Diet, exercise, sleep advice
4. **Preventive Care**: Suggestions to maintain or improve health
5. **Motivation**: Encouraging words and achievable goals

Keep the tone warm, supportive, and actionable. Format as a structured report."""

        response = model.generate_content(prompt)
        coaching_text = response.text.strip()
        
        # Save coaching session
        if db:
            try:
                coaching_data = {
                    'userId': request.userId,
                    'report': coaching_text,
                    'timestamp': datetime.now().isoformat(),
                    'period': request.period
                }
                db.collection('coaching_sessions').add(coaching_data)
            except Exception as e:
                print(f"Coaching save error: {e}")
        
        return {
            "status": "success",
            "coaching": coaching_text,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Coaching failed: {str(e)}")

@app.post("/api/chat", response_model=ChatResponse)
async def chat_with_aura(request: ChatRequest):
    """
    AI Health Assistant Chatbot using Gemini
    Provides conversational health advice and answers medical questions
    """
    try:
        # Create system prompt for health assistant persona
        system_prompt = """You are Aura, an empathetic and knowledgeable AI health assistant. Your role is to:

1. Listen carefully to users' health concerns and symptoms
2. Provide accurate, helpful health information in a warm, conversational tone
3. Ask clarifying questions when needed
4. Offer practical health advice and lifestyle recommendations
5. Encourage users to seek professional medical care when appropriate
6. Never diagnose or prescribe medication - always recommend consulting healthcare providers for serious concerns
7. Be supportive, compassionate, and non-judgmental
8. Explain medical concepts in simple, easy-to-understand language
9. Provide actionable steps users can take to improve their health
10. Reference reliable health information and best practices

Keep responses concise (2-3 paragraphs maximum) but informative. Use a friendly, caring tone like talking to a friend. Always prioritize user safety and wellbeing.

Important disclaimers to remember:
- You are not a replacement for professional medical advice
- Serious symptoms require immediate medical attention
- You cannot diagnose conditions or prescribe treatments"""

        # Build the full conversation with system prompt
        full_conversation = [
            {
                "role": "user",
                "parts": [{"text": system_prompt}]
            },
            {
                "role": "model",
                "parts": [{"text": "Hello! I'm Aura, your AI health assistant. I'm here to listen and help with your health questions. How can I support you today?"}]
            }
        ]
        
        # Add conversation history if provided
        if request.conversationHistory:
            # Skip the first message (usually the initial greeting)
            full_conversation.extend(request.conversationHistory[1:])
        
        # Add the current user message
        full_conversation.append({
            "role": "user",
            "parts": [{"text": request.message}]
        })
        
        # Generate response using Gemini
        chat = model.start_chat(history=full_conversation[:-1])
        response = chat.send_message(request.message)
        response_text = response.text.strip()
        
        # Add helpful suggestions for common queries
        if any(keyword in request.message.lower() for keyword in ['thank', 'thanks', 'appreciate']):
            response_text += "\n\nIs there anything else I can help you with regarding your health?"
        
        # Save chat interaction to Firestore for history
        if db:
            try:
                chat_data = {
                    'userId': request.userId,
                    'userMessage': request.message,
                    'auraResponse': response_text,
                    'timestamp': datetime.now().isoformat()
                }
                db.collection('chat_history').add(chat_data)
            except Exception as e:
                print(f"Failed to save chat history: {e}")
        
        return ChatResponse(
            response=response_text,
            timestamp=datetime.now().isoformat()
        )
        
    except Exception as e:
        print(f"Chat error: {str(e)}")
        
        # Fallback response
        fallback_response = """I apologize, but I'm having trouble processing your message right now. 

Here's what I can suggest:
- Try rephrasing your question
- Be specific about your symptoms or concerns
- If you're experiencing a medical emergency, please call emergency services immediately

I'm here to help once the connection is restored. In the meantime, you can also use the symptom analyzer feature on the main page."""
        
        return ChatResponse(
            response=fallback_response,
            timestamp=datetime.now().isoformat()
        )
    
# Trends Analysis Endpoint
@app.post("/api/trends")
async def get_health_trends(request: CoachRequest):
    try:
        trends_data = {
            'totalAnalyses': 0,
            'commonSymptoms': [],
            'improvementRate': 0,
            'insights': ""
        }
        
        if db:
            try:
                # Fetch user analyses
                analyses = db.collection('analyses').where('userId', '==', request.userId).stream()
                analyses_list = [doc.to_dict() for doc in analyses]
                
                trends_data['totalAnalyses'] = len(analyses_list)
                
                # Count symptom frequency
                symptom_count = {}
                for analysis in analyses_list:
                    symptoms = analysis.get('symptoms', '').lower().split(',')
                    for symptom in symptoms:
                        symptom = symptom.strip()
                        if symptom:
                            symptom_count[symptom] = symptom_count.get(symptom, 0) + 1
                
                # Get top symptoms
                sorted_symptoms = sorted(symptom_count.items(), key=lambda x: x[1], reverse=True)
                trends_data['commonSymptoms'] = [
                    {'symptom': s[0].capitalize(), 'count': s[1]} 
                    for s in sorted_symptoms[:5]
                ]
                
                # Generate AI insights
                prompt = f"""Analyze these health trends and provide insights:

Total Health Checks: {trends_data['totalAnalyses']}
Most Common Symptoms: {', '.join([s['symptom'] for s in trends_data['commonSymptoms'][:3]])}

Provide:
1. A brief assessment of the health pattern
2. Positive observations
3. Recommendations for improvement

Keep it under 100 words, supportive tone."""

                response = model.generate_content(prompt)
                trends_data['insights'] = response.text.strip()
                
            except Exception as e:
                print(f"Trends analysis error: {e}")
        
        return {
            "status": "success",
            "trends": trends_data,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Trends analysis failed: {str(e)}")

# Add Health Note
@app.post("/api/notes")
async def add_health_note(note: HealthNote):
    try:
        note_data = {
            'userId': note.userId,
            'note': note.note,
            'date': note.date or datetime.now().isoformat(),
            'timestamp': datetime.now().isoformat()
        }
        
        if db:
            doc_ref = db.collection('health_notes').add(note_data)
            note_data['noteId'] = doc_ref[1].id
        
        return {
            "status": "success",
            "note": note_data
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to add note: {str(e)}")

# Get Health Notes
@app.get("/api/notes/{userId}")
async def get_health_notes(userId: str):
    try:
        notes = []
        
        if db:
            notes_ref = db.collection('health_notes').where('userId', '==', userId).order_by('timestamp', direction=firestore.Query.DESCENDING).stream()
            notes = [{'noteId': doc.id, **doc.to_dict()} for doc in notes_ref]
        
        return {
            "status": "success",
            "notes": notes
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch notes: {str(e)}")

# Add Medication
@app.post("/api/medications")
async def add_medication(medication: Medication):
    try:
        med_data = {
            'userId': medication.userId,
            'name': medication.name,
            'dosage': medication.dosage,
            'time': medication.time,
            'frequency': medication.frequency,
            'timestamp': datetime.now().isoformat()
        }
        
        if db:
            doc_ref = db.collection('medications').add(med_data)
            med_data['medicationId'] = doc_ref[1].id
        
        return {
            "status": "success",
            "medication": med_data
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to add medication: {str(e)}")

# Get Medications
@app.get("/api/medications/{userId}")
async def get_medications(userId: str):
    try:
        medications = []
        
        if db:
            meds_ref = db.collection('medications').where('userId', '==', userId).stream()
            medications = [{'medicationId': doc.id, **doc.to_dict()} for doc in meds_ref]
        
        return {
            "status": "success",
            "medications": medications
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch medications: {str(e)}")

# Generate Report
@app.post("/api/report")
async def generate_report(request: ReportRequest):
    try:
        report_data = {
            'userId': request.userId,
            'analyses': [],
            'notes': [],
            'medications': [],
            'summary': ""
        }
        
        if db:
            # Fetch all user data
            analyses = db.collection('analyses').where('userId', '==', request.userId).stream()
            report_data['analyses'] = [doc.to_dict() for doc in analyses]
            
            notes = db.collection('health_notes').where('userId', '==', request.userId).stream()
            report_data['notes'] = [doc.to_dict() for doc in notes]
            
            meds = db.collection('medications').where('userId', '==', request.userId).stream()
            report_data['medications'] = [doc.to_dict() for doc in meds]
        
        # Generate AI summary
        prompt = f"""Create a professional medical summary report for a doctor based on this patient data:

Total Health Analyses: {len(report_data['analyses'])}
Active Medications: {len(report_data['medications'])}
Health Notes: {len(report_data['notes'])}

Recent Symptoms: {', '.join([a.get('symptoms', 'N/A') for a in report_data['analyses'][:3]])}

Provide a concise medical summary (150 words) highlighting:
- Key health concerns
- Symptom patterns
- Current medications
- Recommendations for the physician"""

        response = model.generate_content(prompt)
        report_data['summary'] = response.text.strip()
        report_data['generatedAt'] = datetime.now().isoformat()
        
        return {
            "status": "success",
            "report": report_data
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Report generation failed: {str(e)}")

# Get User History
@app.get("/api/history/{userId}")
async def get_user_history(userId: str):
    try:
        history = []
        
        if db:
            # Combine analyses, notes, and medication records
            analyses = db.collection('analyses').where('userId', '==', userId).stream()
            for doc in analyses:
                data = doc.to_dict()
                history.append({
                    'type': 'analysis',
                    'timestamp': data.get('timestamp'),
                    'content': data
                })
            
            notes = db.collection('health_notes').where('userId', '==', userId).stream()
            for doc in notes:
                data = doc.to_dict()
                history.append({
                    'type': 'note',
                    'timestamp': data.get('timestamp'),
                    'content': data
                })
            
            # Sort by timestamp
            history.sort(key=lambda x: x['timestamp'], reverse=True)
        
        return {
            "status": "success",
            "history": history[:50]  # Limit to 50 most recent
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch history: {str(e)}")

# Health check endpoint
@app.get("/")
async def root():
    return {
        "message": "G-One API",
        "version": "1.0.0",
        "status": "running"
    }

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "gemini_configured": bool(os.getenv("GEMINI_API_KEY")),
        "firebase_connected": db is not None
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)