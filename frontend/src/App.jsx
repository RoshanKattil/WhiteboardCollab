import { memo, useEffect, useRef, useState } from 'react'
import { Excalidraw } from '@excalidraw/excalidraw'

const WhiteboardCanvas = memo(function WhiteboardCanvas(props) {
  return (
    <Excalidraw
      excalidrawAPI={function(excalidrawApi) {
        props.apiRef.current = excalidrawApi
      }}
      initialData={props.drawing}
    />
  )
})

function App() {
  const [user, setUser] = useState(null)
  const [page, setPage] = useState('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [drawing, setDrawing] = useState(null)
  const [message, setMessage] = useState('')
  const [collaborators, setCollaborators] = useState([])
  const apiRef = useRef(null)

  function cleanDrawing(data) {
    if (!data) {
      return {elements: []}
    }

    if (data.appState) {
      delete data.appState.collaborators
    }

    return {
      elements: data.elements || [],
      appState: data.appState || {},
      files: data.files || {}
    }
  }

  useEffect(function() {
    fetch('/api/me')
      .then(function(response) {
        return response.json()
      })
      .then(function(data) {
        if (data.username) {
          setUser(data)
          setPage('whiteboard')
          loadWhiteboard()
        }
      })
  }, [])

  function signup() {
    fetch('/api/signup', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({username: username, password: password})
    })
      .then(function(response) {
        return response.json()
      })
      .then(function(data) {
        if (data.username) {
          setUser(data)
          setPage('whiteboard')
          loadWhiteboard()
        } else {
          setMessage('signup did not work')
        }
      })
  }

  function login() {
    fetch('/api/login', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({username: username, password: password})
    })
      .then(function(response) {
        return response.json()
      })
      .then(function(data) {
        if (data.username) {
          setUser(data)
          setPage('whiteboard')
          loadWhiteboard()
        } else {
          setMessage('login did not work')
        }
      })
  }

  function logout() {
    fetch('/api/logout', {method: 'POST'}).then(function() {
      setUser(null)
      setPage('login')
      setDrawing(null)
    })
  }

  function loadWhiteboard() {
    fetch('/api/whiteboard')
      .then(function(response) {
        return response.json()
      })
      .then(function(data) {
        setCollaborators(data.collaborators || [])
        if (data.drawing_json) {
          setDrawing(cleanDrawing(JSON.parse(data.drawing_json)))
        } else {
          setDrawing({elements: []})
        }
      })
  }

  function saveWhiteboard() {
    if (!apiRef.current) {
      return
    }

    const data = {
      elements: apiRef.current.getSceneElements(),
      appState: apiRef.current.getAppState(),
      files: apiRef.current.getFiles()
    }

    if (data.appState) {
      delete data.appState.collaborators
    }

    fetch('/api/whiteboard', {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({drawing_json: JSON.stringify(data)})
    })
      .then(function(response) {
        return response.json()
      })
      .then(function(data) {
        setCollaborators(data.collaborators || [])
        setMessage('saved')
      })
  }

  if (page === 'login' || page === 'signup') {
    return (
      <div className="box">
        <h1>Whiteboard Collab</h1>
        <h2>{page === 'login' ? 'Log in' : 'Sign up'}</h2>
        <input value={username} onChange={function(e) { setUsername(e.target.value) }} placeholder="username" />
        <input value={password} onChange={function(e) { setPassword(e.target.value) }} placeholder="password" type="password" />
        {page === 'login' && <button onClick={login}>Log in</button>}
        {page === 'signup' && <button onClick={signup}>Sign up</button>}
        {page === 'login' && <p><button onClick={function() { setPage('signup') }}>Sign Up</button></p>}
        {page === 'signup' && <p><button onClick={function() { setPage('login') }}>Already have an account?</button></p>}
        <p>{message}</p>
      </div>
    )
  }

  return (
    <div>
      <div className="topbar">
        <b>Whiteboard Collab</b>
        <span> logged in as {user.username}</span>
        <button onClick={saveWhiteboard}>Save</button>
        <button onClick={loadWhiteboard}>Reload</button>
        <button onClick={logout}>Log out</button>
        <span>{message}</span>
        <span className="collaborators">Collaborators: {collaborators.join(', ') || 'none yet'}</span>
      </div>
      <div className="canvas">
        {drawing && <WhiteboardCanvas drawing={drawing} apiRef={apiRef} />}
      </div>
    </div>
  )
}

export default App
