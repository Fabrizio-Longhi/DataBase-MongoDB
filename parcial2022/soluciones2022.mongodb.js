/*1) Buscar los clientes que no tengan el campo active y que o bien posean más de 4
cuentas o bien nacieron entre Abril de 1995 y Marzo de 1997 inclusives. Listar el
nombre, email, fecha de nacimiento y cantidad de cuentas. Limitar el resultado a los
50 primeros clientes de acuerdo al orden alfabético */

use('analytics');

db.customers.find({
    $and : [
        {
            "tier_and_details" : {}},
        {
            $or : [
                {
                    $expr: {
                        $gte : [{$size:"$accounts"},5]
                    }
                },
                {"birthdate": {$gte :ISODate('1995-04-01'),$lte : ISODate('1997-03-31')}}
            ]
        }
    ]
    },
    {
        name:1,
        email:1,
        birthdate:1,
        num_account: {$size : "$accounts"}
    }).sort({"name":1}).limit(50)

/*2) Actualizar las cuentas que tengan un límite entre 8000 y 9000 inclusives,
agregando un nuevo campo "class" con el valor "A" si la cuenta tiene hasta dos
productos y con el valor "B" si tiene 3 o más productos. */

db.accounts.updateMany({
    "limit" : {$gte : 8000, $lte:9000}
    },
    [
        {
        $set : {
            class : {
                $cond : {
                    if : {$expr : {$lte : [{$size:"$products"},2]}}, then : 'A',
                    else: 'B'
                }
            }
            }
    }])
                                   
db.accounts.find({
    "limit" : {$gte:8000,$lte:9000}
})

/*
3) Buscar las transacciones donde la cantidad de transacciones sea mayor a 94.
Listar id de transacción, id de la cuenta, y solo aquellas transacciones que tengan el
código de transacción igual a "buy" y con "total" mayor a 500000. Mostrar el
resultado ordenados por el id de la cuenta en orden decreciente.
HINTS: (i) El operador $filter puede ser de utilidad.  
(ii) Notar que el valor del campo total está en string y requiere conversión 
*/

db.transactions.aggregate([
    {
        $match : {
            "transaction_count" : {$gt : 94}
        }
    },
    {
        $unwind : "$transactions"
    },
    {
        $addFields: {      
          "transactions.convertedTotal": {$toDouble : "$transactions.total"}  //Para convertir
        }
    },
    {
        $group : {
            _id: "$_id",
            account_id : {$first :"$account_id"},
            transactions : {$push : "$transactions"},       //Se convierte de vuelta en array 
        }
    },
    {
        $project : {
            _id : 1,
            account_id : 1,
            transactions : {
                $filter : {                                 //Opera sobre un array
                    input : "$transactions",
                    as :"transaction",
                    cond : {
                        $and : [
                                {$eq : ["$$transaction.transaction_code","buy"]},
                                {$gt : ["$$transaction.convertedTotal",500000]}
                            ]
                        }
                }
            }
        }
    },
    {
        $sort : {account_id : -1}
    }
])

/*4) Crear la vista "transactionCountByCode" que lista el id de transacción, id de la
cuenta, cantidad de transacciones, cantidad de transacciones de compra
(transacciones con transaction_code igual a buy) y cantidad de transacciones de
venta (transacciones con transaction_code igual a sell). Listar el resultado
ordenados por cantidad de transacciones (orden decreciente). */

db.createView("transactionCountByCode",
              "transactions",
    [
        {
            $unwind : "$transactions"
        },
        {
            $group : {
                _id :"$_id",
                transaction_count : {$first : "$transaction_count"},
                trans_buy : {$sum : {$cond: [{ $eq: ["$transactions.transaction_code", "buy"] }, 1, 0]}},
                trans_sell: {$sum : {$cond: [{ $eq: ["$transactions.transaction_code", "sell"] }, 1, 0]}},
            }
        },
        {
            $project : {
                _id : 1,
                account_id : 1,
                transaction_count : 1,
                trans_buy : 1,
                trans_sell : 1,
            }
        },
        {
            $sort : {transaction_count : -1}
        }
    ]
)

/*5) Calcular la suma total, suma total de ventas y suma total de compras de las
transacciones realizadas por año y mes. Mostrar el resultado en orden cronológico.
No se debe mostrar resultados anidados en el resultado.
HINT: El operador $cond o $switch puede ser de utilidad. */

db.transactions.aggregate([
    {
        $unwind : "$transactions"
    },
    {
        $addFields: {      
            "transactions.convertedTotal": {$toDouble : "$transactions.total"}  
          }
    },
    {
        $group : {
            _id: {year : {$year :"$transactions.date"},
                  month : {$month:"$transactions.date"}
            
                },
            total_amount : {$sum: "$transactions.convertedTotal"},
            total_sell: {$sum : {$cond: [{ $eq: ["$transactions.transaction_code", "sell"] }, "$transactions.convertedTotal", 0]}},
            total_buy: {$sum : {$cond: [{ $eq: ["$transactions.transaction_code", "buy"] }, "$transactions.convertedTotal", 0]}},
        }
    },
    {
        $project : {
            year : "$_id.year",
            month: "$_id.month",
            total_amount : 1,
            total_sell: 1,
            total_buy: 1,
            _id: 0
        }
    },
    {
        $sort : {"year": 1, "month": 1}
    }
])




/*7)Especificar reglas de validación en la colección transactions 
(a) usando JSON Schema a los campos: account_id, transaction_count, bucket_start_date,
bucket_end_date y transactions ( y todos sus campos anidados ). Inferir los tipos y
otras restricciones que considere adecuados para especificar las reglas a partir de
los documentos de la colección. 

(b) Luego añadir una regla de validación tal que bucket_start_date debe ser menor o igual a bucket_end_date. 

(c) Testear la regla de validación generando dos casos de falla en la regla de validación y dos casos donde
cumple la regla de validación. Aclarar en la entrega cuales son los casos que fallan y
cuales cumplen la regla de validación. Los casos no deben ser triviales */


db.runCommand({
    collMod: 'transactions',
    validator: {
        $and: [
            {
                $jsonSchema: {
                    bsonType: "object",
                    required: ["account_id", "transaction_count", "bucket_start_date", "bucket_end_date", "transactions"],
                    properties: {
                        account_id: {
                            bsonType: "int",
                            minimum: 0
                        },
                        transaction_count: {
                            bsonType: "int",
                            minimum: 0
                        },
                        bucket_start_date: {
                            bsonType: "date"
                        },
                        bucket_end_date: {
                            bsonType: "date"
                        },
                        transactions: {
                            bsonType: "array",
                            items: {
                                bsonType: "object",
                                required: ["date", "amount", "transaction_code", "symbol", "price", "total"],
                                properties: {
                                    date: {
                                        bsonType: "date"
                                    },
                                    amount: {
                                        bsonType: "int",
                                        minimum: 0
                                    },
                                    transaction_code: {
                                        enum: ["buy", "sell"]
                                    },
                                    symbol: {
                                        enum: [
                                            "znga", "team", "goog", "amzn", "bb", "amd", "fb", "sap", "adbe", 
                                            "aapl", "msft", "ebay", "crm", "csco", "intc", "nflx", "ibm", "nvda"
                                        ]
                                    },
                                    price: {
                                        bsonType: "string",
                                        maxLength: 50
                                    },
                                    total: {
                                        bsonType: "string",
                                        maxLength: 50
                                    }
                                }
                            }
                        }
                    }
                }
            },
            {
                $expr: {
                    $lte: ["$bucket_start_date", "$bucket_end_date"]
                }
            }
        ]
    }
});


//CASOS FALLA 1
db.transactions.insertOne({
    account_id: 1,
    transaction_count: 1,
    bucket_start_date: new Date("2022-01-01"),
    bucket_end_date: new Date("2021-01-01"),
    transactions: [
        {
            date: new Date("2022-01-01"),
            amount: 1,
            transaction_code: "buy",
            symbol: "znga",
            price: "1.0",
            total: "1.0"
        }
    ]
});

//caso falla 2

db.transactions.insertOne({
    account_id: 1,
    transaction_count: 1,
    bucket_start_date: new Date("2022-01-01"),
    bucket_end_date: new Date("2021-01-01"),
    transactions: [
        {
            date: new Date("2022-01-01"),
            amount: 1,
            transaction_code: "epa",
            symbol: "znga",
            price: "1.0",
            total: "1.0"
        }
    ]
});

//CASO EXITO 1

db.transactions.insertOne({
    account_id: 1,
    transaction_count: 1,
    bucket_start_date: new Date("2021-01-01"),
    bucket_end_date: new Date("2022-01-01"),
    transactions: [
        {
            date: new Date("2022-01-01"),
            amount: 1,
            transaction_code: "buy",
            symbol: "znga",
            price: "1.0",
            total: "1.0"
        }
    ]
});

//CASO EXITO 2

db.transactions.insertOne({
    account_id: 1,
    transaction_count: 1,
    bucket_start_date: new Date("2021-01-01"),
    bucket_end_date: new Date("2021-02-01"),
    transactions: [
        {
            date: new Date("2022-01-01"),
            amount: 1,
            transaction_code: "buy",
            symbol: "znga",
            price: "1.0",
            total: "1.0"
        }
    ]
});

/*
PARA CORROBORAR VALORES
db.transactions.aggregate([
    {
        $unwind: "$transactions"
    },
    {
        $group: {
            _id: null, // Agrupamos todo en una sola colección
            symbols: { $addToSet: "$transactions.transaction_code" }
        }
    },
    {
        $project: {
            _id: 0,
            symbols: 1 // Mostramos solo los símbolos
        }
    }
]); */