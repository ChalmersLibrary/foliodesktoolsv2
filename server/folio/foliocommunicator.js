import Folio from '@indexdata/foliojs'

// Escapar ett värde för användning inom citattecken i en CQL-fråga och URL-kodar resultatet
const cqlValue = (value) => encodeURIComponent(String(value).replace(/[\\"*?^]/g, '\\$&'))

class FolioCommunicator {
  constructor(url, tenant, username, password) {
    this.url = url
    this.tenant = tenant,
    this.username = username
    this.password = password
    this.service = null
    this.session = null
    this.sessionStart = null
  }
  
  async createOrUpdateCredentials(userId, password) {
    await this._checkSession()

    const path = "/patron-pin";
    const body = {
      id: userId,
      pin: password
    };

    return await this.session.folioFetch(path, { json: body });
  }

  async getUserWithBarcode(barcode) {
    await this._checkSession()
    
    const path = "/users?limit=1&query="
    const query = `(barcode="${cqlValue(barcode)}" or username="${cqlValue(barcode)}")`
    const body = await this.session.folioFetch(path+query)
    return body.users[0]
  }

  async getPagingSlips() {
    await this._checkSession()
    try {
      const paged = await this._fetchAllRequests('(requestType="Page" and status="Open - Not yet filled") sortby requestDate')
      const recalls = await this._fetchAllRequests('(requestType="Recall" and status="Open - Not yet filled") sortby requestDate')

      const requests = [...paged, ...recalls.filter(request => request.item?.status == 'In process')]

      for (const request of requests) {
        // Reservationer kan sakna item (t.ex. borttaget exemplar)
        if (request.item) {
          request.item.loanType = await this.getItemLoanType(request.itemId)
        }
      }

      return requests
    } catch (error) {
      console.error(error.message);
      throw error
    }
  }

  // Hämtar alla reservationer som matchar frågan, sida för sida
  async _fetchAllRequests(query, pageSize = 200) {
    const requests = []
    let total = Infinity
    while (requests.length < total) {
      const page = await this.session.folioFetch(`/circulation/requests?limit=${pageSize}&offset=${requests.length}&query=${query}`)
      requests.push(...page.requests)
      total = page.totalRecords
      if (page.requests.length === 0) break
    }
    return requests
  }

  async getServicePointsWithHoldShelf() {
    await this._checkSession()
    try {
      let response = await this.session.folioFetch('/service-points?limit=100')
      let sp = response.servicepoints.filter(lib => lib.holdShelfExpiryPeriod != null)
      return sp
    } catch (error) {
      console.error(error.message);
      throw error
    }
  }

  async getShelfList(id) {
    await this._checkSession()
    try {
      let response = await this.session.folioFetch(`/circulation/requests-reports/hold-shelf-clearance/${id}`)
      // response.requests.forEach(async (request, index) => {
      //   let user = await this.getUserWithBarcode(request.requester.barcode)
      //   console.log(index, JSON.stringify(user.personal.middleName,0,2));
      //   response.requests[index].requester.middleName=user.personal.middleName;
      // });

      for (let index = 0; index < response.requests.length; index++) {
        let request = response.requests[index];
        if (request.requester?.barcode) {
          let user = await this.getUserWithBarcode(request.requester.barcode)
          request.requester.middleName=user?.personal?.middleName;
        }
        if (request.item) {
          request.item.loanType = await this.getItemLoanType(request.itemId)
        }
      }
      
      return response
    } catch (error) {
      console.error(error.message);
      throw error
    }
  }

  async getItemLoanType(itemId) {
    if (!itemId) return undefined
    await this._checkSession()
    try {
      const item = await this.session.folioFetch(`/inventory/items/${itemId}`)
      return (item.temporaryLoanType ?? item.permanentLoanType)?.name
    } catch (error) {
      console.error(`Kunde inte hämta lånetyp för exemplar ${itemId}: ${error.message}`)
      return undefined
    }
  }

  async getUser(username) {
    await this._checkSession()

    let path = "/users?limit=1&query=";
    let query = `(username="${cqlValue(username)}")`;

    let data = await this.session.folioFetch(path + query);

    let res = null;
    if (data.totalRecords > 0) {
      res = data.users[0];
    }

    return res;
  }

  // Aktiverar en användare och tar bort utgångsdatumet. FOLIO kräver hela posten vid PUT.
  async reactivateUser(user) {
    await this._checkSession()
    const { expirationDate, ...rest } = user
    await this.session.folioFetch(`/users/${user.id}`, { method: 'PUT', json: { ...rest, active: true } })
  }

  async getUserByExternalSystemId(externalSystemId) {
    await this._checkSession()

    let path = "/users?limit=1&query=";
    let query = `(externalSystemId="${cqlValue(externalSystemId)}")`;

    let data = await this.session.folioFetch(path + query);

    let res = null;
    if (data.totalRecords > 0) {
      res = data.users[0];
    }

    return res;
  }

  async _checkSession() {
    let now = new Date()
    let diff = now - this.sessionStart
    if(!this.session || diff > 1000*60*8) {
      await this._login()
    }
  }

  async _getCredentialsExists(userId) {
    try {
      await this._checkSession()
  
      let path = "/authn/credentials-existence";
      let query = `?userId=${userId}`;
  
      let response = await this.session.folioFetch(path + query);
  
      return response.credentialsExist;
      
    } catch (error) {
      console.error(error.message);
            
    }
  }

  async _login() {
    // console.log('Logging in!')
    
    this.service = Folio.service(this.url)
    this.session = await this.service.login(this.tenant, this.username, this.password)
    this.sessionStart = new Date()
  }

  async _removeCredentials(userId) {
    try {
      await this._checkSession()
  
      let path = "/authn/credentials";
      let query = `?userId=${userId}`;
  
      let response = await this.session.folioFetch(path + query, {method: "DELETE"});   
  
      return response;
      
    } catch (error) {
      console.error(error.message);
            
    }
  }

}

export default FolioCommunicator