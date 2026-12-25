const mongoose = require('mongoose')

const pinSchema = new mongoose.Schema({
    pincode :{
        type : Number,
        required : true
    },
    available :{
        type : Boolean,
        require : true
    }
})

const  PINcode = (mongoose.models['PinCode'] || mongoose.model('PinCode', pinSchema));

module.exports = PINcode