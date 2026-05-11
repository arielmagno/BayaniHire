Create a React hook useFirestore[Collection] for the [COLLECTION_NAME] Firestore collection.

- Returns { data, loading, error }
- Uses onSnapshot for real-time updates
- Cleans up subscription in useEffect return
- Types the document with the Worker/Match/[TYPE] interface
- Handles pagination with startAfter cursor
