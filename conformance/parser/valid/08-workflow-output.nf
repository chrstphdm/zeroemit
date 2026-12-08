workflow {
    main:
    tiles = channel.of('A01', 'A02')

    publish:
    tiles = tiles
}

output {
    tiles {
        path 'tiles'
    }
}
