params {
    threshold: Integer = 5
    threshold: Integer = 6
}

output {
    tiles {
        path 'tiles'
        colour 'red'
        index {
            path 'index.csv'
            separator ','
        }
    }
}

workflow ONLY_NAMED {
    main:
    println(params.threshold)
}
