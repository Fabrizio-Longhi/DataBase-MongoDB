use ('mflix');


/*1) Cantidad de cines (theaters) por estado */

db.theaters.aggregate([
    {
        $group : {
            _id: "$location.address.state",
            theaters_per_state: {$count:{}}
        }
    },
    {
        $sort : {theaters_per_state : -1}
    }
])

/*2) Cantidad de estados con al menos dos cines (theaters) registrados. */

db.theaters.aggregate([
    {
        $group : {
            _id: "$location.address.state",
            state_more_two_theaters: {$count:{}}
        }
    },
    {
        $match : {
                state_more_two_theaters : {$gte : 2}
        }
    },
    {
        $count : "state_more_two_theaters"
    }
])


/*3) Cantidad de películas dirigidas por "Louis Lumière". Se puede responder sin pipeline de
agregación, realizar ambas queries. */

db.movies.aggregate([
    {
        $unwind: "$directors"
    },
    {
        $group : {
            _id: "$directors",
            num_movies: {$count: {}}

        }
    },
    {
        $match : {
            _id: "Louis Lumière"
        }
    },
    {
        $project:{
            _id: 0,
            num_movies : 1
        } 
    }
])

db.movies.find(
    { "directors": "Louis Lumière" 

    }
).count();  


/*4) Cantidad de películas estrenadas en los años 50 (desde 1950 hasta 1959). Se puede
responder sin pipeline de agregación, realizar ambas queries. */

db.movies.aggregate([
    {
        $match : {
            "year" : {$gte : 1950 , $lte : 1959}
        }
    },
    {
        $count: "movies_beetwen_years"
    }
])

db.movies.find({
    "year": {$gte : 1950 , $lte : 1959}
    }).count()

/*5) Listar los 10 géneros con mayor cantidad de películas (tener en cuenta que las películas
pueden tener más de un género). Devolver el género y la cantidad de películas. Hint:
unwind puede ser de utilidad */

db.movies.aggregate([
    {
        $unwind: "$genres"
    },
    {
        $group : {
            _id: "$genres",
            movies_per_genre: {$count:{}}
        }
    },
    {
        $project : {
            _id: 0,
            genre: "$_id",
            movies_per_genre: 1
        }
    },
    {
        $sort: {movies_per_genre: -1}
    },
    {
        $limit: 10
    }
])

/*6) Top 10 de usuarios con mayor cantidad de comentarios, mostrando Nombre, Email y
Cantidad de Comentarios. */

db.comments.aggregate([
    {
        $group : {
            _id : "$email",
            name : {$first: "$name" }, 
            comments_per_person: {$count : {}}
        }
    },
    {
        $project : {
            name : 1,
            _id : 0,
            email : "$_id",
            comments_per_person:1
        }
    },
    {
        $sort : {comments_per_person:-1}
    },
    {
        $limit : 10
    }
])

/*7) Ratings de IMDB promedio, mínimo y máximo por año de las películas estrenadas en
los años 80 (desde 1980 hasta 1989), ordenados de mayor a menor por promedio del
año.*/

db.movies.aggregate([
    {
        $match : {
            "year" : {$gte: 1980, $lte : 1989}
        }
    },
    {
        $group : {
            _id: "$year",
            min_rat : {$min: "$imdb.rating"},
            max_rat : {$max: "$imdb.rating"},
            avg_rat : {$avg: "$imdb.rating"}
        }
    },
    {
        $project : {
            _id: 0,
            year: "$_id",
            min_rat: 1,
            max_rat: 1,
            avg_rat: 1,
        }
    },
    {
        $sort: {avg_rat: -1}
    }
])

/*8) Título, año y cantidad de comentarios de las 10 películas con más comentarios */

db.comments.aggregate([
    {
        $group : {
            _id : "$movie_id",
            num_comments : {$count:{}}
        }
    },
    {
        $lookup: {
          from: "movies",
          localField: "_id",            /*Por el group, pero representa el movie_id de la coleccion comments */
          foreignField: "_id",          /*represebta _id coleccion movie */
          as: "movie"
        }
    },
    {
        $unwind: "$movie"
    },
    {
        $project : {
            title: "$movie.title",
            year:"$movie.year",
            num_comments:1
        }
    },
    {
        $sort : {num_comments:-1}
    },
    {
        $limit : 10
    }
])

/*9)
Crear una vista con los 5 géneros con mayor cantidad de comentarios, junto con la
cantidad de comentarios. */

db.createView("top_5_genre",
              "comments",
              [
                {
                    $group : {
                        _id : "$movie_id",
                        num_comments : {$count:{}}
                    }
                },
                {
                    $lookup: {
                      from: "movies",
                      localField: "_id",            
                      foreignField: "_id",          
                      as: "movie"
                    }
                },
                {
                    $unwind: "$movie"
                },
                {
                    $unwind: "$genre"
                },
                {
                    $group: {
                        _id: "$genre",
                        num_comments: { $sum: "$num_comments" }         /*Sumamos los comentarios de las peliculas de cada genero */
                    }
                },
                {
                    $project : {
                        _id: 0,
                        genre: "$_id",
                        num_comments:1
                    }
                },
                {
                    $sort: { num_comments: -1 }
                },
                {
                    $limit: 5
                }
              ]
)

/*10) . Listar los actores (cast) que trabajaron en 2 o más películas dirigidas por "Jules Bass".
Devolver el nombre de estos actores junto con la lista de películas (solo título y año)
dirigidas por “Jules Bass” en las que trabajaron.
a. Hint1: addToSet
b. Hint2: {'name.2': {$exists: true}} permite filtrar arrays con al menos 2
elementos, entender por qué.*/

db.movies.aggregate([
    {
        $unwind : "$cast"
    },
    {
        $match :{
            directors : {$in: ["Jules Bass"] }
        }
    },
    {
        $group : {
            _id:"$cast",
            movies_with_jules : {$sum: 1},
            movies : {$addToSet:{"title": "$title", "year":"$year"}}
        }
    },
    {
        $match : {
            movies_with_jules : {$gte:2} 
        }
    },
    {
        $project : {
            _id: 0,
            actor: "$_id",
            movies:1
        }
    }

])

/*Podria ser sino:  $match: {
                   "movies.2":
                    { $exists: true }
        } */

/*11) Listar los usuarios que realizaron comentarios durante el mismo mes de lanzamiento de
la película comentada, mostrando Nombre, Email, fecha del comentario, título de la
película, fecha de lanzamiento. HINT: usar $lookup con multiple condiciones */

db.movies.aggregate([
    {
        $lookup : {
            from: "comments",
            let:{ movie_title: "$title", movie_realeased: "$released"},
            pipeline: [
                {
                    $match : {
                        $expr: {                    /*Expresion para comparar campos de diferentes colecciones */
                            $eq: [
                                {$month: "$date"},   
                                {$month: "$$movie_realeased"} /*$$ --> se refiere a variabls de let */
                            ]
                        }
                    }
                },
                {
                    $project : {
                        name: 1,
                        email: 1,
                        date: 1
                    }
                }
            ],
            as: "comments"
        }
    },
    {
        $unwind: "$comments"
    },
    {
        $project : {
            _id: 0,
            name: "$comments.name",
            email: "$comments.email",
            date: "$comments.date",
            title: 1,
            realeased: 1
        }
    }
])

/*12 ) Listar el id y nombre de los restaurantes junto con su puntuación máxima, mínima y la
suma total. Se puede asumir que el restaurant_id es único.
a. Resolver con $group y accumulators.
b. Resolver con expresiones sobre arreglos (por ejemplo, $sum) pero sin $group.
c. Resolver como en el punto b) pero usar $reduce para calcular la puntuación
total.
d. Resolver con find.*/

use ('restaurantdb');

//a)
db.restaurants.aggregate([
    {
        $unwind: "$grades"
    },
    {
        $group : {
            _id: "$_id",
            score_max : {$max: "$grades.score"},
            score_min : {$min: "$grades.score"},
            score_total : {$sum: "$grades.score"}
        }
    }
])


//b)

db.restaurants.aggregate([
    {
        $project: {
            _id: 1,
            name: 1,
            score_max: { $max: "$grades.score" },
            score_min: { $min: "$grades.score" },
            score_total: { $sum: "$grades.score" }
        }
    }
])

//c) 

db.restaurants.aggregate([
    {
        $project: {
            _id: 1,
            name: 1,
            score_max: { $max: "$grades.score" },
            score_min: { $min: "$grades.score" },
            score_total: {
                $reduce: {
                    input: "$grades.score",
                    initialValue: 0,
                    in: { $add: ["$$value", "$$this"] }
                }
            }
        }
    }
])

//d)

db.restaurants.find({}, {
    _id: 1,
    name: 1,
    grades: 1
}).forEach(function(restaurant) {
    let scores = restaurant.grades.map(grade => grade.score);
    let min_score = Math.min(...scores);
    let max_score = Math.max(...scores);
    let result_score = scores.reduce((a, b) => a + b, 0);
    printjson({
        _id: restaurant._id,
        name: restaurant.name,
        min_score: min_score,
        max_score: max_score,
        result_score: result_score
    });
});