require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// Health check
app.get('/', (req, res) => {
  res.json({ 
    status: 'ok', 
    service: 'SleepyTales API',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy' });
});

// ============================================
// STORIES ENDPOINTS
// ============================================

// Generate a new story
app.post('/api/stories/generate', async (req, res) => {
  try {
    const { childId, theme, voiceId } = req.body;
    
    // TODO: Integrate with AI story generation (Claude/GPT)
    // TODO: Generate audio with ElevenLabs/TTS
    
    const story = {
      child_id: childId,
      title: 'Luna and the Moonbeam Garden',
      content: `Once upon a time, in a magical forest far away, there lived a brave little rabbit named Luna. Every night, she would hop through the silver moonbeams, collecting stardust for her friends.

One special evening, Luna discovered a hidden garden where the flowers glowed like tiny stars. "This must be the Moonbeam Garden!" she whispered with wonder.

The garden was tended by a wise old owl named Oliver, who welcomed Luna with open wings. "You have a kind heart," Oliver said. "Would you like to help me plant new moonflowers?"

Together, they planted seeds that would grow into the brightest flowers in the forest. And from that night on, Luna visited the garden every evening, making the world a little more magical, one moonflower at a time.

The End.`,
      theme: theme || 'adventure',
      duration_minutes: 5,
      voice_id: voiceId
    };
    
    // Save to database
    const { data, error } = await supabase
      .from('stories')
      .insert(story)
      .select()
      .single();
    
    if (error) throw error;
    
    res.json({ success: true, story: data });
  } catch (error) {
    console.error('Story generation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get stories for a child
app.get('/api/stories/:childId', async (req, res) => {
  try {
    const { childId } = req.params;
    
    const { data, error } = await supabase
      .from('stories')
      .select('*')
      .eq('child_id', childId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    
    res.json({ stories: data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// CHILDREN ENDPOINTS
// ============================================

// Create a child profile
app.post('/api/children', async (req, res) => {
  try {
    const { parentId, name, age } = req.body;
    
    const { data, error } = await supabase
      .from('children')
      .insert({ parent_id: parentId, name, age })
      .select()
      .single();
    
    if (error) throw error;
    
    res.json({ success: true, child: data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get children for a parent
app.get('/api/children/:parentId', async (req, res) => {
  try {
    const { parentId } = req.params;
    
    const { data, error } = await supabase
      .from('children')
      .select('*, streaks(*)')
      .eq('parent_id', parentId);
    
    if (error) throw error;
    
    res.json({ children: data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// VOICES ENDPOINTS
// ============================================

// Add a new voice
app.post('/api/voices', async (req, res) => {
  try {
    const { parentId, name, relationship, sampleAudioUrl } = req.body;
    
    // TODO: Send to ElevenLabs for voice cloning
    // const elevenLabsVoiceId = await cloneVoice(sampleAudioUrl);
    
    const { data, error } = await supabase
      .from('voices')
      .insert({
        parent_id: parentId,
        name,
        relationship,
        sample_audio_url: sampleAudioUrl,
        // elevenlabs_voice_id: elevenLabsVoiceId
      })
      .select()
      .single();
    
    if (error) throw error;
    
    res.json({ success: true, voice: data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get voices for a parent
app.get('/api/voices/:parentId', async (req, res) => {
  try {
    const { parentId } = req.params;
    
    const { data, error } = await supabase
      .from('voices')
      .select('*')
      .eq('parent_id', parentId)
      .eq('is_active', true);
    
    if (error) throw error;
    
    res.json({ voices: data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// GAMIFICATION ENDPOINTS
// ============================================

// Record a story play
app.post('/api/plays', async (req, res) => {
  try {
    const { childId, storyId, completed, durationListened } = req.body;
    
    const { data, error } = await supabase
      .from('story_plays')
      .insert({
        child_id: childId,
        story_id: storyId,
        completed,
        duration_listened: durationListened
      })
      .select()
      .single();
    
    if (error) throw error;
    
    // Update story play count
    await supabase.rpc('increment_play_count', { story_id: storyId });
    
    res.json({ success: true, play: data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get streak info for a child
app.get('/api/streaks/:childId', async (req, res) => {
  try {
    const { childId } = req.params;
    
    const { data, error } = await supabase
      .from('streaks')
      .select('*')
      .eq('child_id', childId)
      .single();
    
    if (error) throw error;
    
    res.json({ streak: data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
  console.log(`🌙 SleepyTales API running on port ${PORT}`);
  console.log(`📚 Ready to tell bedtime stories!`);
});
