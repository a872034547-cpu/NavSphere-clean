/**
 * 工具状态管理 Hook
 */

'use client'

import { useReducer, useCallback } from 'react'
import type { ToolState, ToolAction } from '../core/types'

const initialState: ToolState = {
  input: '',
  output: '',
  error: null,
  isProcessing: false,
  history: []
}

function toolReducer(state: ToolState, action: ToolAction): ToolState {
  switch (action.type) {
    case 'SET_INPUT':
      return { ...state, input: action.payload, error: null }
    
    case 'SET_OUTPUT':
      return { ...state, output: action.payload, error: null }
    
    case 'SET_ERROR':
      return { ...state, error: action.payload, isProcessing: false }
    
    case 'SET_PROCESSING':
      return { ...state, isProcessing: action.payload }
    
    case 'RESET':
      return { ...initialState, history: state.history }
    
    case 'ADD_TO_HISTORY':
      const newHistory = [action.payload, ...(state.history || [])].slice(0, 10)
      return { ...state, history: newHistory }
    
    default:
      return state
  }
}

export function useToolState(defaultInput = '') {
  const [state, dispatch] = useReducer(toolReducer, {
    ...initialState,
    input: defaultInput
  })

  const setInput = useCallback((input: string) => {
    dispatch({ type: 'SET_INPUT', payload: input })
  }, [])

  const setOutput = useCallback((output: string) => {
    dispatch({ type: 'SET_OUTPUT', payload: output })
  }, [])

  const setError = useCallback((error: string | null) => {
    dispatch({ type: 'SET_ERROR', payload: error })
  }, [])

  const setProcessing = useCallback((isProcessing: boolean) => {
    dispatch({ type: 'SET_PROCESSING', payload: isProcessing })
  }, [])

  const reset = useCallback(() => {
    dispatch({ type: 'RESET' })
  }, [])

  const addToHistory = useCallback((item: string) => {
    dispatch({ type: 'ADD_TO_HISTORY', payload: item })
  }, [])

  return {
    state,
    actions: {
      setInput,
      setOutput,
      setError,
      setProcessing,
      reset,
      addToHistory
    }
  }
}

export type UseToolStateReturn = ReturnType<typeof useToolState>