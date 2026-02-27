import { Router } from 'express'
import { categoryTagRouter } from '../modules/categoryTag/route'
import { proposalRouter } from '../modules/proposal/route'
import { impactRouter } from '../modules/impactReport/route'
import { whatsappRouter } from '../modules/whatsapp/route'
import { logsRouter } from './logs'

export const router = Router()

router.use('/category-tag', categoryTagRouter)
router.use('/proposals', proposalRouter)
router.use('/impact-reports', impactRouter)
router.use('/whatsapp', whatsappRouter)
router.use('/logs', logsRouter)
