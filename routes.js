const express =require('express')
const { register, login, getAllUser, getAvailableUser } = require('./controller/admin')
const { createMeeting,  updateMeeting, deleteMeeting, getMeetings, checkMeeting } = require('./controller/meeting')
const verifyToken = require('./utilities/authintication')
const router = express.Router()

router.get('/' , (req ,res)=>{
    res.status(200).send({status : true , msg : "Testing successfully"})
})


router.post('/register', register)
router.post('/login',login)
router.get('/user' , getAllUser)
router.post('/avl/user' , getAvailableUser)

router.post('/meeting', verifyToken , createMeeting)
router.get('/meeting', getMeetings)
router.put('/meeting', updateMeeting)
router.delete('/meeting', deleteMeeting)
router.get('/avl/meeting' , checkMeeting)





module.exports= router