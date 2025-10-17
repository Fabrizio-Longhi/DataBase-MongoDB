/*1) Buscar las ventas realizadas en "London", "Austin" o "San Diego"; a un customer con
edad mayor-igual a 18 años que tengan productos que hayan salido al menos 1000
y estén etiquetados (tags) como de tipo "school" o "kids" (pueden tener más
etiquetas).
Mostrar el id de la venta con el nombre "sale", la fecha (“saleDate"), el storeLocation,
y el "email del cliente. No mostrar resultados anidados. */

use('analytic');

db.sales.find({
    "storeLocation" : {$in : ["London","Austin","San Diego"]},
    "customer.age" : {$gte :18},
    items : {
        $elemMatch : {
            tags : {$in  : ["school","kids"]},
            price : {$gte: 1000}
        },
    }
    },
    {
        sale :"$_id",
        saleDate :1,
        storeLocation:1,
        "customer.email":1
    })

/*2) Buscar las ventas de las tiendas localizadas en Seattle, donde el método de compra
sea ‘In store’ o ‘Phone’ y se hayan realizado entre 1 de febrero de 2014 y 31 de enero
de 2015 (ambas fechas inclusive). Listar el email y la satisfacción del cliente, y el
monto total facturado, donde el monto de cada item se calcula como 'price *
quantity'. Mostrar el resultado ordenados por satisfacción (descendente), frente a
empate de satisfacción ordenar por email (alfabético). */

db.sales.aggregate([
    {
        $unwind : "$items"
    },
    {
        $match : {
            $and : [
                {"storeLocation" : {$eq : "Seattle"}},
                {"saleDate" : {$gte : ISODate ('2014-02-01'),$lte : ISODate ('2015-03-31')}},
                {"purchaseMethod": {$in : ["In Store","Phone"]}}
            ]
        }
    },
    {
        $group : {
            _id: "$_id",
            total_amount : {$sum : {$multiply : ["$items.price","$items.quantity"]}},
            email : {$first : "$customer.email"},
            satisfaction : {$first : "$customer.satisfaction"}
        }
    },
    {
        $project: {
            email:1,
            satisfaction:1,
            total_amount : 1,
        }
    },
    {
        $sort : {satisfaction:-1,email:1}
    }
])


/*3)  Crear la vista salesInvoiced que calcula el monto mínimo, monto máximo, monto
total y monto promedio facturado por año y mes. Mostrar el resultado en orden
cronológico. No se debe mostrar campos anidados en el resultado.*/

db.createView ("salesInvoiced","sales",
    [
        {
            $unwind : "$items"
        },
        {
            $group : {
                _id: {
                     year: {$year: "$saleDate"},
                     month: {$month: "$saleDate"}
                 },
                min_amount : {$min : {$multiply : ["$items.price","$items.quantity"]}},
                max_amount : {$max : {$multiply : ["$items.price","$items.quantity"]}},
                total_amount : {$sum : {$multiply : ["$items.price","$items.quantity"]}},
                avg_amount : {$avg : {$multiply : ["$items.price","$items.quantity"]}}
            }
        },
        {
            $sort : {"_id.year": 1, "_id.month": 1}
        }
    ]
)


/*4) Mostrar el storeLocation, la venta promedio de ese local, el objetivo a cumplir de
ventas (dentro de la colección storeObjectives) y la diferencia entre el promedio y el
objetivo de todos los locales. */

db.sales.aggregate([
    {
        $unwind : "$items"
    },
    {
        $lookup: {
          from: 'storeObjectives',
          localField: 'storeLocation',
          foreignField: '_id',
          as: 'objetives_store'
        }
    },
    {
        $unwind : "$objetives_store"
    },
    {
        $group : {
            _id: "$storeLocation",
            avg_sales : {$avg: {$multiply : ["$items.price","$items.quantity"]}},
            objetive : {$first: "$objetives_store.objective"},
            //Podria ser sin unwind: objective: { $first: { $arrayElemAt: ["$objetives_store.objective", 0] } }
           // dif : {$subtract: ["$avg_sales","$objetive"]}
        }
    },
    {
        $addFields: {
          dif: {$subtract: ["$avg_sales","$objetive"]}
        }
    },
    {
        $project : {
            _id : 0,
            storeLocation : "$_id",
            avg_sales:1,
            objetive:1,
            dif:1
        }
    }
])

/*5) Especificar reglas de validación en la colección sales utilizando JSON Schema.
a. Las reglas se deben aplicar sobre los campos: saleDate, storeLocation,
purchaseMethod, y customer ( y todos sus campos anidados ). Inferir los tipos y otras restricciones que considere adecuados para especificar las
reglas a partir de los documentos de la colección.
b. Para testear las reglas de validación crear un caso de falla en la regla de
validación y un caso de éxito (Indicar si es caso de falla o éxito) */


//a)

db.runCommand({
    collMod: "sales",
    validator : { 
        $jsonSchema: {
            bsonType: "object",
            required : ["saleDate","storeLocation","purchaseMethod","customer"],
            properties : {
                saleDate : {
                    bsonType : "date",
                },
                storeLocation : {
                   enum : ["Denver", "Seattle", "Austin", "London", "New York", "San Diego"]
                },
                purchaseMethod: {
                    enum : ["In Store","Phone","Online"]
                },
                customer: {
                    bsonType: "object",
                    required: ["gender","age","email","satisfaction"],
                    properties : {
                        gender : {
                            enum : ["M","F"]
                        },
                        age : {
                            bsonType : "int"
                        },
                        email : {
                            bsonType: 'string',
                            pattern: '^(.*)@(.*)\\.(.{2,4})$'
                        },
                        satisfaction : {
                            bsonType : "int",
                            minimum : 1,
                            maximum : 5
                        }
                    }
                } 
            }
    }
}
})

//b)

//Caso exito

db.sales.insertOne ({
    saleDate: new Date(),
    storeLocation: "London",
    purchaseMethod: "Phone",
    customer : {
        gender : "M",
        age : 25,
        email : "juan@gmail.com",
        satisfaction : 5
    },
})

//Caso fallo 

db.sales.insertOne ({
    saleDate: new Date(),
    storeLocation: "London",
    purchaseMethod: "Phone",
    customer : {
        gender : "M",
        age : 25,
        email : "juangmail.com",
        satisfaction : 6
    }
})