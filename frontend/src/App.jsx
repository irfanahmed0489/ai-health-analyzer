import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Heart, Plus, Calendar, TrendingUp, MessageSquare, FileText, Home, BookOpen, Pill, LogOut, User, Loader } from 'lucide-react';
import { signInWithGoogle, signOut as firebaseSignOut, onAuthChange } from './firebaseService';
import { analyzeSymptoms, getHealthCoaching, getHealthTrends, addNote, getNotes, addMedication, getMedications, generateReport, getUserHistory } from './apiService';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
// import { useSpeechSynthesis } from 'use-speech-synthesis';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

// Login Component
const Login = ({ onLogin }) => {
  const [isLoading, setIsLoading] = useState(false);
  
  const handleLogin = async () => {
    try {
      setIsLoading(true);
      await signInWithGoogle();
      onLogin();
    } catch (error) {
      console.error('Login error:', error);
      alert('Failed to sign in. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-8 md:p-12 max-w-md w-full">
        <div className="text-center mb-8">
          <div className="inline-block p-4 bg-gradient-to-br from-green-400 to-blue-500 rounded-full mb-4">
            <Heart className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">AI Health Analyzer</h1>
          <p className="text-gray-600">Your personal health companion powered by Gemini AI</p>
        </div>
        
        <button
          onClick={handleLogin}
          disabled={isLoading}
          className="w-full bg-gradient-to-r from-green-500 to-blue-500 text-white py-4 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {isLoading ? (
            <Loader className="w-6 h-6 animate-spin" />
          ) : (
            <>
              <svg className="w-6 h-6" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Sign in with Google
            </>
          )}
        </button>
        
        <p className="text-xs text-gray-500 text-center mt-6">
          By signing in, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
};

// Home Component with Voice
const HomePage = ({ onAnalyze, user }) => {
  const [symptoms, setSymptoms] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const { transcript, listening, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition();
  const { speak, cancel } = useSpeechRecognition();
  
  useEffect(() => {
    if (transcript) {
      setSymptoms(prev => prev + ' ' + transcript);
    }
  }, [transcript]);
  
  const handleVoiceInput = () => {
    if (listening) {
      SpeechRecognition.stopListening();
    } else {
      resetTranscript();
      SpeechRecognition.startListening({ continuous: true });
    }
  };
  


  const handleAnalyze = async () => {
    if (!symptoms.trim()) return;
    
    setIsAnalyzing(true);
    try {
      const result = await analyzeSymptoms(symptoms, user.uid);
      
      // Speak the top result
      const topDisease = result.predictions[0];
      const message = `Analysis complete. The most likely condition is ${topDisease.disease} with ${topDisease.confidence} percent confidence. ${topDisease.advice}`;
      // speak({ text: message });
      
      onAnalyze(symptoms, result);
    } catch (error) {
      console.error('Analysis error:', error);
      alert('Failed to analyze symptoms. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };
  
  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-2">How are you feeling?</h2>
        <p className="text-gray-600">Describe your symptoms and Aura will analyze them</p>
      </div>
      
      <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Your Symptoms
        </label>
        <textarea
          value={symptoms}
          onChange={(e) => setSymptoms(e.target.value)}
          placeholder="e.g., fever, sore throat, fatigue..."
          className="w-full h-32 p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
        />
        
        {/* {listening && (
          <div className="mt-2 text-sm text-red-600 animate-pulse">
            🎤 Listening... Speak now
          </div>
        )} */}
        
        <div className="flex gap-3 mt-4">
          {/* {browserSupportsSpeechRecognition && (
            <button
              onClick={handleVoiceInput}
              className={`flex-1 py-3 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center gap-2 ${
                listening 
                  ? 'bg-red-500 text-white animate-pulse' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              {listening ? 'Stop Listening' : 'Voice '}
            </button>
          )} */}
          
          <button
            onClick={handleAnalyze}
            disabled={!symptoms.trim() || isAnalyzing}
            className="flex-1 bg-gradient-to-r from-green-500 to-blue-500 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isAnalyzing ? (
              <>
                <Loader className="w-5 h-5 animate-spin" />
                Analyzing...
              </>
            ) : (
              'Analyze Symptoms'
            )}
          </button>
        </div>
      </div>
      
      <div className="bg-gradient-to-r from-green-100 to-blue-100 rounded-2xl p-6">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-white rounded-lg">
            <Heart className="w-6 h-6 text-green-500" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-800 mb-1">Meet Aura, Your AI Assistant</h3>
            <p className="text-sm text-gray-600">
              I can listen to your symptoms and provide instant health insights powered by Google Gemini AI. Try the voice input feature!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// Results Component
const ResultsPage = ({ symptoms, results, onBack }) => {
  const getSeverityColor = (severity) => {
    switch (severity?.toLowerCase()) {
      case 'mild': return 'text-green-600';
      case 'moderate': return 'text-yellow-600';
      case 'severe': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };
  
  return (
    <div className="max-w-3xl mx-auto">
      <button onClick={onBack} className="mb-6 text-green-600 hover:text-green-700 font-medium">
        ← Back to Input
      </button>
      
      <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
        <h3 className="font-semibold text-gray-700 mb-2">Analyzed Symptoms:</h3>
        <p className="text-gray-600 bg-gray-50 p-3 rounded-lg">{symptoms}</p>
      </div>
      
      <h2 className="text-2xl font-bold text-gray-800 mb-4">AI Analysis Results</h2>
      
      {results.predictions.map((result, idx) => (
        <div key={idx} className="bg-white rounded-2xl shadow-lg p-6 mb-4">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="text-xl font-bold text-gray-800">{result.disease}</h3>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-sm text-gray-500">Ranked #{idx + 1}</span>
                <span className={`text-sm font-semibold ${getSeverityColor(result.severity)}`}>
                  {result.severity || 'N/A'}
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-green-600">{result.confidence}%</div>
              <div className="text-xs text-gray-500">Confidence</div>
            </div>
          </div>
          
          <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
            <div 
              className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full transition-all duration-1000"
              style={{ width: `${result.confidence}%` }}
            />
          </div>
          
          <div className="bg-blue-50 rounded-lg p-4">
            <h4 className="font-semibold text-gray-700 mb-1">Recommended Action:</h4>
            <p className="text-gray-600 text-sm">{result.advice}</p>
          </div>
        </div>
      ))}
      
      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-r-lg">
        <p className="text-sm text-yellow-800">
          <strong>Disclaimer:</strong> This is AI-powered analysis for informational purposes only. 
          Always consult a healthcare professional for proper diagnosis and treatment.
        </p>
      </div>
    </div>
  );
};

// Notes Component
const NotesPage = ({ user }) => {
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  useEffect(() => {
    fetchNotes();
  }, [user]);
  
  const fetchNotes = async () => {
    try {
      const response = await getNotes(user.uid);
      setNotes(response.notes || []);
    } catch (error) {
      console.error('Failed to fetch notes:', error);
    }
  };
  
  const handleAddNote = async () => {
    if (!newNote.trim()) return;
    
    setIsLoading(true);
    try {
      await addNote(user.uid, newNote);
      setNewNote('');
      await fetchNotes();
    } catch (error) {
      alert('Failed to add note');
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Health Journal</h2>
      
      <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
        <textarea
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          placeholder="Write a note about your health..."
          className="w-full h-24 p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none mb-3"
        />
        <button
          onClick={handleAddNote}
          disabled={isLoading}
          className="w-full bg-gradient-to-r from-green-500 to-blue-500 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {isLoading ? <Loader className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
          Add Note
        </button>
      </div>
      
      <div className="space-y-4">
        {notes.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No notes yet. Start journaling your health!
          </div>
        ) : (
          notes.map(note => (
            <div key={note.noteId || note.id} className="bg-white rounded-xl shadow p-4">
              <p className="text-gray-700 mb-2">{note.note}</p>
              <span className="text-xs text-gray-500">{note.date}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// Medication Tracker
const MedicationPage = ({ user }) => {
  const [meds, setMeds] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    dosage: '',
    time: '09:00',
    frequency: 'Daily'
  });
  
  useEffect(() => {
    fetchMedications();
  }, [user]);
  
  const fetchMedications = async () => {
    try {
      const response = await getMedications(user.uid);
      setMeds(response.medications || []);
    } catch (error) {
      console.error('Failed to fetch medications:', error);
    }
  };
  
  const handleAddMedication = async (e) => {
    e.preventDefault();
    try {
      await addMedication(user.uid, formData);
      setFormData({ name: '', dosage: '', time: '09:00', frequency: 'Daily' });
      setShowForm(false);
      await fetchMedications();
    } catch (error) {
      alert('Failed to add medication');
    }
  };
  
  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Medication Tracker</h2>
      
      <button 
        onClick={() => setShowForm(!showForm)}
        className="w-full bg-gradient-to-r from-green-500 to-blue-500 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 mb-6"
      >
        <Plus className="w-5 h-5 inline mr-2" />
        {showForm ? 'Cancel' : 'Add Medication'}
      </button>
      
      {showForm && (
        <form onSubmit={handleAddMedication} className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Medication Name"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
              required
            />
            <input
              type="text"
              placeholder="Dosage (e.g., 500mg)"
              value={formData.dosage}
              onChange={(e) => setFormData({...formData, dosage: e.target.value})}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
              required
            />
            <input
              type="time"
              value={formData.time}
              onChange={(e) => setFormData({...formData, time: e.target.value})}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
              required
            />
            <select
              value={formData.frequency}
              onChange={(e) => setFormData({...formData, frequency: e.target.value})}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option>Daily</option>
              <option>Twice Daily</option>
              <option>Weekly</option>
              <option>As Needed</option>
            </select>
            <button 
              type="submit"
              className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700"
            >
              Save Medication
            </button>
          </div>
        </form>
      )}
      
      <div className="space-y-4">
        {meds.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No medications tracked yet
          </div>
        ) : (
          meds.map(med => (
            <div key={med.medicationId || med.id} className="bg-white rounded-xl shadow-lg p-5">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-800">{med.name}</h3>
                  <p className="text-gray-600 text-sm">{med.dosage} • {med.frequency}</p>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1 text-green-600">
                    <Calendar className="w-4 h-4" />
                    <span className="text-sm font-medium">{med.time}</span>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// Trends Dashboard
const TrendsPage = ({ user }) => {
  const [trends, setTrends] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    fetchTrends();
  }, [user]);
  
  const fetchTrends = async () => {
    try {
      const response = await getHealthTrends(user.uid);
      setTrends(response.trends);
    } catch (error) {
      console.error('Failed to fetch trends:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  if (isLoading) {
    return <div className="text-center py-12"><Loader className="w-8 h-8 animate-spin mx-auto" /></div>;
  }
  
  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Health Trends</h2>
      
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gradient-to-br from-green-400 to-green-500 rounded-xl p-6 text-white">
          <div className="text-3xl font-bold mb-1">{trends?.totalAnalyses || 0}</div>
          <div className="text-sm opacity-90">Total Analyses</div>
        </div>
        <div className="bg-gradient-to-br from-blue-400 to-blue-500 rounded-xl p-6 text-white">
          <div className="text-3xl font-bold mb-1">{trends?.commonSymptoms?.length || 0}</div>
          <div className="text-sm opacity-90">Tracked Symptoms</div>
        </div>
        <div className="bg-gradient-to-br from-purple-400 to-purple-500 rounded-xl p-6 text-white">
          <div className="text-3xl font-bold mb-1">{trends?.improvementRate || 0}%</div>
          <div className="text-sm opacity-90">Improvement Rate</div>
        </div>
      </div>
      
      {trends?.commonSymptoms && trends.commonSymptoms.length > 0 && (
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4">Most Common Symptoms</h3>
          <div className="space-y-3">
            {trends.commonSymptoms.map((item, idx) => (
              <div key={idx}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-gray-700">{item.symptom}</span>
                  <span className="text-gray-500">{item.count} times</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full"
                    style={{ width: `${Math.min(item.count * 10, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {trends?.insights && (
        <div className="bg-gradient-to-r from-green-100 to-blue-100 rounded-2xl p-6">
          <h3 className="font-bold text-gray-800 mb-2 flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            AI Insight
          </h3>
          <p className="text-gray-700">{trends.insights}</p>
        </div>
      )}
    </div>
  );
};

// Coach Component
const CoachPage = ({ user }) => {
  const [coaching, setCoaching] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const requestCoaching = async () => {
    setIsLoading(true);
    try {
      const response = await getHealthCoaching(user.uid);
      setCoaching(response.coaching);
    } catch (error) {
      alert('Failed to get coaching');
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">AI Health Coach</h2>
      
      {!coaching ? (
        <div className="text-center py-12">
          <div className="p-4 bg-gradient-to-br from-green-400 to-blue-500 rounded-full inline-block mb-4">
            <MessageSquare className="w-12 h-12 text-white" />
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">Get Personalized Health Coaching</h3>
          <p className="text-gray-600 mb-6">AI-powered insights based on your health history</p>
          <button 
            onClick={requestCoaching}
            disabled={isLoading}
            className="bg-gradient-to-r from-green-500 to-blue-500 text-white px-8 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 disabled:opacity-50"
          >
            {isLoading ? 'Generating...' : 'Request Coaching Session'}
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-gradient-to-br from-green-400 to-blue-500 rounded-full">
              <MessageSquare className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-gray-800">Your Health Coaching Report</h3>
              <p className="text-sm text-gray-500">Generated by Gemini AI</p>
            </div>
          </div>
          
          <div className="prose prose-sm max-w-none">
            <div className="whitespace-pre-wrap text-gray-700">{coaching}</div>
          </div>
          
          <button 
            onClick={requestCoaching}
            disabled={isLoading}
            className="mt-6 w-full bg-gradient-to-r from-green-500 to-blue-500 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 disabled:opacity-50"
          >
            {isLoading ? 'Generating...' : 'Request New Session'}
          </button>
        </div>
      )}
    </div>
  );
};

// Report Generator
const ReportPage = ({ user }) => {
  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const generatePDFReport = () => {
    if (!report) return;
    
    const doc = new jsPDF();
    
    // Header
    doc.setFillColor(34, 197, 94);
    doc.rect(0, 0, 210, 30, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.text('Health Report', 20, 20);
    
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, 40);
    doc.text(`Patient: ${user.displayName || user.email}`, 20, 46);
    
    // Summary
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text('Medical Summary', 20, 60);
    
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    const summaryLines = doc.splitTextToSize(report.summary, 170);
    doc.text(summaryLines, 20, 70);
    
    // Statistics Table
    const yPos = 70 + (summaryLines.length * 5) + 10;
    doc.autoTable({
      startY: yPos,
      head: [['Metric', 'Count']],
      body: [
        ['Total Analyses', report.analyses.length],
        ['Active Medications', report.medications.length],
        ['Health Notes', report.notes.length]
      ],
      theme: 'grid',
      headStyles: { fillColor: [34, 197, 94] }
    });
    
    // Recent Analyses
    if (report.analyses.length > 0) {
      doc.addPage();
      doc.setFontSize(14);
      doc.setFont(undefined, 'bold');
      doc.text('Recent Symptom Analyses', 20, 20);
      
      const analysesData = report.analyses.slice(0, 5).map(a => [
        new Date(a.timestamp).toLocaleDateString(),
        a.symptoms,
        a.predictions[0]?.disease || 'N/A'
      ]);
      
      doc.autoTable({
        startY: 30,
        head: [['Date', 'Symptoms', 'Top Diagnosis']],
        body: analysesData,
        theme: 'striped',
        headStyles: { fillColor: [34, 197, 94] }
      });
    }
    
    // Save PDF
    doc.save(`health-report-${new Date().toISOString().split('T')[0]}.pdf`);
  };
  
  const handleGenerateReport = async () => {
    setIsLoading(true);
    try {
      const response = await generateReport(user.uid);
      setReport(response.report);
    } catch (error) {
      alert('Failed to generate report');
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Doctor's Report</h2>
      
      {!report ? (
        <div className="text-center py-12">
          <div className="p-4 bg-gradient-to-br from-green-400 to-blue-500 rounded-full inline-block mb-4">
            <FileText className="w-12 h-12 text-white" />
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">Generate Health Report</h3>
          <p className="text-gray-600 mb-6">Create a comprehensive PDF report for your doctor</p>
          <button 
            onClick={handleGenerateReport}
            disabled={isLoading}
            className="bg-gradient-to-r from-green-500 to-blue-500 text-white px-8 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 disabled:opacity-50 inline-flex items-center gap-2"
          >
            {isLoading ? <Loader className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
            {isLoading ? 'Generating...' : 'Generate Report'}
          </button>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
            <h3 className="font-bold text-gray-800 mb-4">Report Preview</h3>
            <div className="border border-gray-200 rounded-lg p-4 mb-4 bg-gray-50">
              <h4 className="font-semibold text-gray-700 mb-2">Patient: {user.displayName || user.email}</h4>
              <p className="text-sm text-gray-600 mb-3">Generated: {new Date().toLocaleDateString()}</p>
              
              <div className="space-y-2 text-sm mb-4">
                <div className="flex justify-between py-1 border-b border-gray-200">
                  <span className="text-gray-600">Total Analyses:</span>
                  <span className="font-medium">{report.analyses.length}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-200">
                  <span className="text-gray-600">Active Medications:</span>
                  <span className="font-medium">{report.medications.length}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-gray-600">Health Notes:</span>
                  <span className="font-medium">{report.notes.length}</span>
                </div>
              </div>
              
              <div className="bg-blue-50 rounded-lg p-3">
                <h5 className="font-semibold text-sm text-gray-700 mb-1">AI Summary:</h5>
                <p className="text-xs text-gray-600">{report.summary}</p>
              </div>
            </div>
            
            <div className="flex gap-3">
              <button 
                onClick={generatePDFReport}
                className="flex-1 bg-gradient-to-r from-green-500 to-blue-500 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center justify-center gap-2"
              >
                <FileText className="w-5 h-5" />
                Download PDF Report
              </button>
              <button 
                onClick={handleGenerateReport}
                disabled={isLoading}
                className="px-6 bg-gray-100 text-gray-700 py-3 rounded-xl font-semibold hover:bg-gray-200 transition-all duration-300"
              >
                Refresh
              </button>
            </div>
          </div>
          
          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-r-lg">
            <p className="text-sm text-yellow-800">
              This report includes AI analyses, medication history, and symptom trends. Share it with your healthcare provider for better care.
            </p>
          </div>
        </>
      )}
    </div>
  );
};

// History Component
const HistoryPage = ({ user }) => {
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    fetchHistory();
  }, [user]);
  
  const fetchHistory = async () => {
    try {
      const response = await getUserHistory(user.uid);
      setHistory(response.history || []);
    } catch (error) {
      console.error('Failed to fetch history:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  if (isLoading) {
    return <div className="text-center py-12"><Loader className="w-8 h-8 animate-spin mx-auto" /></div>;
  }
  
  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">History</h2>
      
      <div className="space-y-4">
        {history.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No history available yet
          </div>
        ) : (
          history.map((item, idx) => (
            <div key={idx} className="bg-white rounded-xl shadow p-5">
              <div className="flex items-start justify-between mb-2">
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  item.type === 'analysis' ? 'bg-green-100 text-green-700' :
                  'bg-blue-100 text-blue-700'
                }`}>
                  {item.type === 'analysis' ? 'Analysis' : 'Note'}
                </span>
                <span className="text-xs text-gray-500">
                  {new Date(item.timestamp).toLocaleDateString()}
                </span>
              </div>
              <p className="text-gray-700">
                {item.type === 'analysis' 
                  ? `Symptoms: ${item.content.symptoms} - ${item.content.predictions[0]?.disease || 'N/A'}`
                  : item.content.note
                }
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// Main App Component
const App = () => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState('home');
  const [currentSymptoms, setCurrentSymptoms] = useState('');
  const [analysisResults, setAnalysisResults] = useState(null);
  
  useEffect(() => {
    const unsubscribe = onAuthChange((authUser) => {
      setUser(authUser);
      setIsLoading(false);
    });
    
    return () => unsubscribe();
  }, []);
  
  const handleSignOut = async () => {
    try {
      await firebaseSignOut();
      setUser(null);
      setCurrentPage('home');
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 flex items-center justify-center">
        <Loader className="w-12 h-12 animate-spin text-green-500" />
      </div>
    );
  }
  
  if (!user) {
    return <Login onLogin={() => setIsLoading(false)} />;
  }
  
  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'notes', label: 'Notes', icon: BookOpen },
    { id: 'medication', label: 'Meds', icon: Pill },
    { id: 'trends', label: 'Trends', icon: TrendingUp },
    { id: 'coach', label: 'Coach', icon: MessageSquare },
    { id: 'report', label: 'Report', icon: FileText },
    { id: 'history', label: 'History', icon: Calendar }
  ];
  
  const handleAnalyze = (symptoms, results) => {
    setCurrentSymptoms(symptoms);
    setAnalysisResults(results);
    setCurrentPage('results');
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-green-400 to-blue-500 rounded-lg">
              <Heart className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-800">AI Health Analyzer</h1>
              <p className="text-xs text-gray-500">Powered by Gemini AI</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 bg-gray-100 px-3 py-2 rounded-lg">
              <User className="w-4 h-4 text-gray-600" />
              <span className="text-sm text-gray-700">{user.displayName || user.email}</span>
            </div>
            <button
              onClick={handleSignOut}
              className="text-gray-600 hover:text-gray-800 p-2 hover:bg-gray-100 rounded-lg transition"
              title="Sign Out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>
      
      {/* Navigation */}
      <nav className="bg-white border-b sticky top-16 z-40">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex overflow-x-auto gap-1 py-2 scrollbar-hide">
            {navItems.map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setCurrentPage(item.id);
                    if (item.id === 'home') {
                      setCurrentSymptoms('');
                      setAnalysisResults(null);
                    }
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition-all ${
                    currentPage === item.id
                      ? 'bg-gradient-to-r from-green-500 to-blue-500 text-white shadow-md'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-sm font-medium">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>
      
      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {currentPage === 'home' && <HomePage onAnalyze={handleAnalyze} user={user} />}
        {currentPage === 'results' && analysisResults && (
          <ResultsPage 
            symptoms={currentSymptoms} 
            results={analysisResults} 
            onBack={() => {
              setCurrentPage('home');
              setCurrentSymptoms('');
              setAnalysisResults(null);
            }} 
          />
        )}
        {currentPage === 'notes' && <NotesPage user={user} />}
        {currentPage === 'medication' && <MedicationPage user={user} />}
        {currentPage === 'trends' && <TrendsPage user={user} />}
        {currentPage === 'coach' && <CoachPage user={user} />}
        {currentPage === 'report' && <ReportPage user={user} />}
        {currentPage === 'history' && <HistoryPage user={user} />}
      </main>
      
      {/* Footer */}
      <footer className="bg-white border-t mt-12 py-6">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm text-gray-500">
          <p>AI Health Analyzer • Not a substitute for professional medical advice</p>
          <p className="mt-1">Powered by Google Gemini AI & Firebase</p>
        </div>
      </footer>
    </div>
  );
};

export default App;