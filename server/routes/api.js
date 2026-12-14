import 'dotenv/config'
import express from 'express'
import jwt from 'jsonwebtoken'
import FolioCommunicator from '../folio/foliocommunicator.js'

const router = express.Router()

const jwtSecret = process.env.JWTSECRET
const users = JSON.parse(process.env.USERS)
const deniedGroups = process.env.DENIEDGROUPS

let folio = new FolioCommunicator(process.env.OKAPIURL, process.env.OKAPITENANT, process.env.OKAPIUSER, process.env.OKAPIPWD)


const isPinResetAllowed = (user) => !(deniedGroups ?? '').includes(user.patronGroup)
// Inaktiva användare med utgångsdatum får byta PIN; de aktiveras då igen
const needsReactivation = (user) => !user.active && !!user.expirationDate

const verifyToken = (req, res, next) => {
  const token = req.cookies["token"] || req.headers['authorization'] || req.headers.authorization

  if(!token) {
    return res.status(403).send('A token is required')
  }
  
  try {
    // const decoded = jwt.verify(token.split(' ')[1], jwtSecret)
    const decoded = jwt.verify(token, jwtSecret)
    req.user = decoded
  } catch (error) {
    console.log(error.message);
    return res.status(403).send('A token is required')
  }
  return next()
}

// Miljö (t.ex. development/test/production) så att gränssnittet kan markera icke-produktion.
// Kräver ingen inloggning eftersom menyn visas även på inloggningssidan.
router.get('/environment', (req, res) => {
  res.json({ environment: process.env.NODE_ENV ?? 'production' })
})

router.post('/session/login', (req,res) => {
  try {
    const {username, password} = req.body

    if(!(username && password)) {
      return res.status(400).send('Användarnamn och lösenord krävs')
    }
    // Object.hasOwn: "username in users" träffar även ärvda egenskaper som toString
    if(Object.hasOwn(users, username) && users[username] === password) {
      let expires = Math.floor(Date.now() / 1000) + (4*60*60)
      let user = {username}
      const token = jwt.sign({user, exp: expires}, jwtSecret)
      user.token = token
      user.exp = expires
      res.status(200).json(user)
    } else {
      res.status(401).send('Invalid credentials!')
    }
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Inloggningen misslyckades')
  }
})

router.get('/info', verifyToken, (req, res) => {

  // const token = res.locals.cookie['token']||req.body.token || req.query.token || req.headers['authorization']
  const token = req.headers['authorization']
  
  // console.log(req.headers)
  res.json(token || {token: 'Empty'})
  
})

router.get('/user/:barcode', verifyToken,  async (req, res) => {
  let barcode = req.params.barcode
  // console.log(barcode);
  
  try {
    let user = await folio.getUserWithBarcode(barcode)
    if (!user) {
      return res.status(404).send('Användaren hittades inte')
    }
    user.pwdReset = isPinResetAllowed(user)
    user.reactivateOnPinChange = needsReactivation(user)
    // console.log(JSON.stringify(user,0,2));
    
    res.json(user)
  } catch (error) {
    console.error("Something went wrong.", error.message)
    res.status(500).send(error.message)
  }
})

router.post('/user/changepin', verifyToken, async (req,res) => {
  let username = req.body.username
  let password = req.body.password

  // console.log(username, password);
  

  if (typeof password !== 'string' || !/^\d{6}$/.test(password)) {
    return res.status(400).send('PIN-koden måste vara 6 siffror')
  }

  try {
    const user = await folio.getUser(username)
    if (!user) {
      return res.status(404).send('Användaren hittades inte')
    }
    const reactivate = needsReactivation(user)
    // 422 och inte 403, så att gränssnittet inte tolkar det som utgången inloggning
    if (!isPinResetAllowed(user) || !(user.active || reactivate)) {
      return res.status(422).send('PIN-byte är inte tillåtet för användaren')
    }
    await folio.createOrUpdateCredentials(user.id, password)

    if (reactivate) {
      try {
        await folio.reactivateUser(user)
      } catch (error) {
        console.error('Återaktivering misslyckades:', error.message)
        return res.status(500).send('PIN-koden byttes, men användaren kunde inte aktiveras igen')
      }
    }
    res.json({ reactivated: reactivate })
  } catch (error) {
    console.error('PIN-byte misslyckades:', error.message);
    res.status(500).send('PIN-byte misslyckades')
  }
  
})

router.get('/getPagingSlips', verifyToken, async (req,res) => {
  // console.log('Fetching slips');
  
  try {
    let slips = await folio.getPagingSlips();
    // console.log(slips.length);
    
    res.json(slips)
  } catch (error) {
    console.error(error.message)
    res.status(500).send('Kunde inte hämta framplockningslistan')
  }
})

router.get('/getServicePoints', verifyToken, async (req,res) => {
  try {
    let sp = await folio.getServicePointsWithHoldShelf()
    res.json(sp)
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Kunde inte hämta servicepunkter')
  }
})

router.get('/getShelfList/:id', verifyToken, async (req, res) => {
  const id = req.params.id
  try {
    let shelfList = await folio.getShelfList(id)
    res.json(shelfList)
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Kunde inte hämta reservationshyllan')
  }
})

export default router