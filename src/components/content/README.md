# Content Components

This directory contains components for the content viewing system:

## Components

1. **ContentSidebar.tsx** - Navigation sidebar showing videos and quizzes
2. **VideoPlayer.tsx** - YouTube video player with completion tracking
3. **QuizViewer.tsx** - Interactive quiz component with answer submission

## Usage

These components are used together in the `ContentViewerPage` to provide a complete learning experience with:
- Video lectures
- Interactive quizzes
- Progress tracking
- Sidebar navigation

## Data Structure

The system expects content data in the following Firestore structure:

```
collection: content
document: {contentId} (e.g., 'react')
{
  "content": [
    {
      "lectureName": "Introduction",
      "lectureNumber": 1,
      "quizzes": ["quiz_id_1"],
      "video": {
        "platform": "youtube",
        "id": "yZ0f1Apb5CU"
      }
    }
  ]
}

subcollection: quizzes
document: {quiz_id}
{
  "questions": [
    {
      "answer": "B",
      "description": "What is React?",
      "optionA": "Framework",
      "optionB": "Library", 
      "optionC": "Language",
      "optionD": "Script",
      "questionNumber": 1
    }
  ]
}
```
