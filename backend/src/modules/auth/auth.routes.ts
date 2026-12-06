import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.js'
import {
  deleteMeHandler,
  getMeHandler,
  loginHandler,
  logoutHandler,
  patchMeHandler,
  refreshHandler,
  registerHandler,
} from './auth.controller.js'

export const authRouter = Router()
authRouter.post('/register', ...registerHandler)
authRouter.post('/login', ...loginHandler)
authRouter.post('/refresh', ...refreshHandler)
authRouter.post('/logout', logoutHandler)

export const meRouter = Router()
meRouter.use(requireAuth)
meRouter.get('/', getMeHandler)
meRouter.patch('/', patchMeHandler)
meRouter.delete('/', deleteMeHandler)
